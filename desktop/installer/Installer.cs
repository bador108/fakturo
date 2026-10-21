using System;
using System.IO;
using System.Diagnostics;
using System.Reflection;
using System.Security.Cryptography;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Markup;
using System.Windows.Media.Imaging;

[assembly: AssemblyTitle("Instalace Fakturo")]
[assembly: AssemblyProduct("Fakturo")]
[assembly: AssemblyCompany("Fakturo")]
[assembly: AssemblyVersion("__VERSION__.0")]
[assembly: AssemblyFileVersion("__VERSION__.0")]

internal static class Installer {
  static Window window;
  static bool busy, complete, preview;
  static readonly string destination = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Fakturo");
  static readonly string expectedHash = "__PAYLOAD_SHA256__";
  static T Find<T>(string name) where T : class { return window.FindName(name) as T; }

  [STAThread]
  static void Main(string[] args) {
    if (Array.IndexOf(args, "--verify-only") >= 0) {
      string target = Path.Combine(Path.GetTempPath(), "Fakturo-verify-" + Guid.NewGuid().ToString("N") + ".exe");
      try { ExtractVerified(target, new Progress<double>()); Environment.ExitCode = 0; }
      catch { Environment.ExitCode = 1; }
      finally { try { File.Delete(target); } catch { } }
      return;
    }
    preview = Array.IndexOf(args, "--preview") >= 0;
    try {
      var assembly = Assembly.GetExecutingAssembly();
      using (var stream = assembly.GetManifestResourceStream("Fakturo.Layout")) window = (Window)XamlReader.Load(stream);
      using (var stream = assembly.GetManifestResourceStream("Fakturo.Icon")) {
        var icon = new BitmapImage(); icon.BeginInit(); icon.CacheOption = BitmapCacheOption.OnLoad; icon.StreamSource = stream; icon.EndInit(); icon.Freeze();
        Find<Image>("BrandIcon").Source = icon; window.Icon = icon;
      }
      Find<Button>("Close").Click += delegate { if (!busy) window.Close(); };
      Find<FrameworkElement>("DragArea").MouseLeftButtonDown += delegate { window.DragMove(); };
      window.KeyDown += delegate(object sender, KeyEventArgs e) { if (e.Key == Key.Escape && !busy) window.Close(); };
      window.Closing += delegate(object sender, System.ComponentModel.CancelEventArgs e) { if (busy) e.Cancel = true; };
      Find<Button>("Install").Click += Install;
      if (preview) Find<TextBlock>("Footer").Text = "Náhled instalátoru · bez instalace";
      new Application().Run(window);
    } catch (Exception) { MessageBox.Show("Instalátor se nepodařilo spustit. Stáhni prosím novou kopii z Faktura.", "Fakturo", MessageBoxButton.OK, MessageBoxImage.Error); Environment.ExitCode = 1; }
  }

  static async void Install(object sender, RoutedEventArgs e) {
    var button = Find<Button>("Install");
    if (complete) {
      try { if (!preview) Process.Start(new ProcessStartInfo(Path.Combine(destination, "Fakturo.exe")) { UseShellExecute = true }); window.Close(); }
      catch { ShowError("Fakturo se nepodařilo otevřít. Spusť ho z nabídky Start."); }
      return;
    }
    if (!preview && Process.GetProcessesByName("Fakturo").Length > 0) { ShowError("Fakturo je právě otevřené. Ulož si práci, zavři aplikaci a zkus instalaci znovu."); return; }
    busy = true; button.IsEnabled = false; Find<Button>("Close").IsEnabled = false;
    Find<TextBlock>("Error").Visibility = Visibility.Collapsed;
    Find<StackPanel>("Benefits").Visibility = Visibility.Collapsed;
    Find<StackPanel>("ProgressArea").Visibility = Visibility.Visible;
    Find<TextBlock>("Title").Text = "Chvilku pro nás.\nVíce času\npro tebe.";
    Find<TextBlock>("Subtitle").Text = "Připravuji tvoje nové Fakturo. Tohle okno můžeš nechat otevřené.";
    button.Content = "Instaluji…";
    string temp = null;
    try {
      if (preview) { await Task.Delay(1500); }
      else {
        var root = Path.Combine(Path.GetTempPath(), "FakturoInstaller");
        temp = Path.GetFullPath(Path.Combine(root, Guid.NewGuid().ToString("N")));
        if (!temp.StartsWith(Path.GetFullPath(root) + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)) throw new IOException();
        Directory.CreateDirectory(temp);
        string payload = Path.Combine(temp, "Fakturo-Install.exe");
        var progress = new Progress<double>(value => { Find<ProgressBar>("Progress").Value = value; Find<TextBlock>("ProgressText").Text = "Připravuji instalační soubory… " + ((int)value).ToString() + " %"; });
        await Task.Run(() => ExtractVerified(payload, progress));
        Find<ProgressBar>("Progress").IsIndeterminate = true;
        Find<TextBlock>("ProgressText").Text = "Instaluji aplikaci a vytvářím zástupce…";
        int exit = await Task.Run(() => {
          var process = Process.Start(new ProcessStartInfo(payload, "/S /currentuser /D=" + destination) { UseShellExecute = false, CreateNoWindow = true, WindowStyle = ProcessWindowStyle.Hidden });
          process.WaitForExit(); int code = process.ExitCode; process.Dispose(); return code;
        });
        if ((exit != 0 && exit != 3010) || !File.Exists(Path.Combine(destination, "Fakturo.exe"))) throw new IOException("Install failed");
      }
      complete = true;
      Find<ProgressBar>("Progress").IsIndeterminate = false; Find<ProgressBar>("Progress").Value = 100;
      Find<TextBlock>("ProgressText").Text = "Hotovo. Fakturo je připravené.";
      Find<TextBlock>("Title").Text = "Můžeš začít.\nFakturo je\npřipravené.";
      Find<TextBlock>("Subtitle").Text = "Otevři aplikaci a přihlas se svým účtem. Potom už se vrátíš rovnou ke své práci.";
      button.Content = preview ? "Zavřít náhled    ✓" : "Otevřít Fakturo    →";
    } catch { ShowError("Instalace se nepodařila. Zkontroluj volné místo na disku a zkus to znovu. Pokud problém trvá, stáhni nový instalátor."); button.Content = "Zkusit instalaci znovu    →"; }
    finally {
      busy = false; button.IsEnabled = true; Find<Button>("Close").IsEnabled = true;
      if (temp != null) { try { Directory.Delete(temp, true); } catch { } }
    }
  }

  static void ExtractVerified(string target, IProgress<double> progress) {
    using (var input = Assembly.GetExecutingAssembly().GetManifestResourceStream("Fakturo.Payload"))
    using (var output = new FileStream(target, FileMode.CreateNew, FileAccess.Write, FileShare.None))
    using (var hash = SHA256.Create()) {
      byte[] buffer = new byte[256 * 1024]; long total = 0; int count; double previous = -1;
      while ((count = input.Read(buffer, 0, buffer.Length)) > 0) {
        output.Write(buffer, 0, count); hash.TransformBlock(buffer, 0, count, buffer, 0); total += count;
        double percent = Math.Floor(total * 100.0 / input.Length); if (percent != previous) { progress.Report(percent); previous = percent; }
      }
      hash.TransformFinalBlock(new byte[0], 0, 0);
      string actual = BitConverter.ToString(hash.Hash).Replace("-", "").ToLowerInvariant();
      if (!String.Equals(actual, expectedHash, StringComparison.Ordinal)) throw new IOException("Invalid checksum");
    }
  }
  static void ShowError(string message) { var error = Find<TextBlock>("Error"); error.Text = message; error.Visibility = Visibility.Visible; }
}
