import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
const root=process.cwd();
const destination=path.join(root,'src/lib/assistant/knowledge.json');
const languages=['cs','en','de','fr','es','it','pl','nl','pt','sk'];
const excluded=new Set(['demo','phoneDemo','appDemo']); // Fictitious demo customers are not product/user facts.
const locales=Object.fromEntries(languages.map(locale=>{
 const data=JSON.parse(fs.readFileSync(path.join(root,`src/i18n/messages/${locale}.json`),'utf8'));
 return [locale,Object.fromEntries(Object.entries(data).filter(([key])=>!excluded.has(key)))];
}));
// The pricing module is our trusted source code, evaluated only by this build-time generator.
const exports={};
const source=fs.readFileSync(path.join(root,'src/lib/pricing.ts'),'utf8');
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports},{timeout:1000});
let custom=[];
if(fs.existsSync(destination))custom=JSON.parse(fs.readFileSync(destination,'utf8')).custom??[];
const knowledge={schemaVersion:1,sources:['src/i18n/messages/{locale}.json','src/lib/pricing.ts'],pricing:{currency:'CZK',plans:exports.PRICES,features:exports.FEATURES},locales,custom};
fs.writeFileSync(destination,JSON.stringify(knowledge,null,2)+'\n');
console.log(`Faktík knowledge: ${languages.length} languages, ${fs.statSync(destination).size} bytes. Custom entries preserved.`);
