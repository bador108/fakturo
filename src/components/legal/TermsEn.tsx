import { Link } from '@/i18n/navigation'
import { LC, LegalDocument, LegalList, LegalSection } from './LegalLayout'

// Anglický překlad obchodních podmínek (src/app/[locale]/(public)/obchodni-podminky/page.tsx).
// Při změně české verze je potřeba upravit i tenhle překlad.
export function TermsEn() {
  const link = { color: LC.primary, textDecoration: 'none' }
  return (
    <LegalDocument
      kicker="Legal document"
      title="Terms of service"
      validity="Effective from 1 January 2026 · Last updated: 28 September 2026"
      notice="This English version is a translation provided for convenience. In case of any discrepancy, the Czech version prevails."
    >
      <LegalSection title="1. Provider and introductory provisions">
        <p>The Fakturo service (<strong>fakturo.online</strong>) is operated by Jiří Zahrádka, company ID (IČO) 29695759, a sole trader registered under the Czech Trade Licensing Act (the “Provider”). The registered address can be found in the public Czech trade register.</p>
        <p style={{ marginTop: 12 }}>These terms govern the mutual rights and obligations of the Provider and the person who uses the Fakturo service (the “User”). By registering an account or using the service, the User agrees to these terms.</p>
        <p style={{ marginTop: 12 }}>Contact email: <strong>support@fakturo.online</strong></p>
      </LegalSection>

      <LegalSection title="2. Description of the service">
        <p>Fakturo is a web application for creating and managing invoices, keeping records of clients and expenses, tracking cash flow and related invoicing tasks, intended mainly for freelancers, sole traders and small businesses.</p>
        <p style={{ marginTop: 12 }}>The service can be used in a free version with a limited set of features or in paid versions (Start, Pro) with extended features. The current scope and prices of each version are listed on the <Link href="/cenik" style={link}>Pricing</Link> page.</p>
        <p style={{ marginTop: 12 }}>The User is responsible for making sure that invoices issued with Fakturo meet the requirements of the country where the User does business. In some countries (for example Italy, Poland or Portugal) electronic invoicing through a government system or certified software is mandatory, which Fakturo does not currently provide.</p>
      </LegalSection>

      <LegalSection title="3. Registration and user account">
        <LegalList items={[
          'Full use of the service requires registering a user account.',
          'The User must provide true and accurate information when registering and invoicing.',
          'The User is responsible for securing access to their account and for all activity carried out under it.',
          'The Provider may suspend or close an account if there is a reasonable suspicion of misuse of the service or a breach of these terms.',
        ]} />
      </LegalSection>

      <LegalSection title="4. Price and payment terms">
        <LegalList items={[
          'Paid versions are paid as a subscription (monthly or yearly) through the Stripe payment gateway. Prices are in Czech crowns (CZK); any conversion to another currency is made by the User’s bank.',
          'The subscription renews automatically until the User cancels it.',
          'A trial period (if offered) is limited in time and, unless the User actively cancels, turns into a paid subscription for the selected plan when it ends.',
          'The User can cancel the subscription at any time in the account settings; the service remains active until the end of the period already paid for.',
          'The Provider reserves the right to change prices for the future; the User will be informed in advance of any price increase of their current plan.',
        ]} />
      </LegalSection>

      <LegalSection title="5. Withdrawal from the contract">
        <p>If the User is a consumer, under Section 1829 of the Czech Civil Code they have the right to withdraw from the contract within 14 days of its conclusion without giving a reason.</p>
        <p style={{ marginTop: 12 }}>Given the nature of the service (digital content or a service supplied immediately), the User acknowledges that by actively using a paid feature before the 14-day period expires (for example by generating an invoice on a paid plan), the right to withdraw ceases to the relevant extent under Section 1837(l) of the Czech Civil Code.</p>
        <p style={{ marginTop: 12 }}>A withdrawal request can be sent to <strong>support@fakturo.online</strong>.</p>
      </LegalSection>

      <LegalSection title="6. Rights and obligations of the User">
        <LegalList items={[
          'The User is responsible for the content and accuracy of the data they enter into invoices and other documents (their own and their clients’ data).',
          'The User undertakes not to use the service for unlawful purposes or to create fictitious or fraudulent documents.',
          'The Provider is not responsible for the tax or accounting correctness of documents created by the User — Fakturo is a tool, not tax advice. Tax estimates in the app are indicative only.',
        ]} />
      </LegalSection>

      <LegalSection title="7. Liability and availability of the service">
        <LegalList items={[
          'The Provider strives for maximum availability of the service but does not guarantee uninterrupted, error-free operation (third-party infrastructure outages, maintenance, etc.).',
          'The Provider is not liable for damage caused by unavailability of the service, loss of data caused by a third party, or incorrect use of the service by the User.',
          'The Provider’s liability for damage caused in connection with the use of the service is limited to the amount of subscription fees paid for the last 12 months.',
          'This does not affect consumer rights that cannot be limited by contract.',
        ]} />
      </LegalSection>

      <LegalSection title="8. Protection of personal data">
        <p>The processing of personal data in connection with the use of the service is governed by the separate <Link href="/gdpr" style={link}>Privacy policy</Link>.</p>
      </LegalSection>

      <LegalSection title="9. Processing of personal data of the User’s clients">
        <p>The Provider processes data about customers, suppliers and other persons that the User enters into the service on behalf of the User. The User is their controller and the Provider their processor within the meaning of Article 28 of Regulation (EU) 2016/679 (GDPR). This article is the data processing agreement between the User and the Provider and is concluded electronically together with these terms.</p>
        <LegalList items={[
          'Subject matter, purpose and duration: processing takes place only for the purpose of providing the service (creating, storing, sending and keeping records of invoices, reminders, clients and expenses) and only while the User uses the service.',
          'Categories of data subjects and data: the User’s customers and suppliers and their contact persons; identification and contact data (name, address, company ID, VAT ID, email, phone) and billing and payment data (items, amounts, bank details, payment status).',
          'Instructions: the Provider processes data only on the User’s instructions, which the User gives by configuring and using the service, and in accordance with these terms. If an instruction would, in the Provider’s opinion, infringe data protection regulations, the Provider will notify the User without delay.',
          'Confidentiality: persons with access to the data are bound by confidentiality.',
          'Security: the Provider takes measures under Art. 32 GDPR, in particular encrypted data transfer, separation of each user’s data in the database, access only for necessary persons and regular encrypted backups.',
          'Sub-processors: the User gives general consent to the engagement of the sub-processors listed in the Privacy policy (hosting, database, sending emails). The Provider binds them to the same level of data protection. The Provider informs the User of any intended change at least 14 days in advance; the User may object to the change and terminate the contract.',
          'Transfers outside the EU: take place only on the basis of a European Commission adequacy decision or EU standard contractual clauses.',
          'Assistance: the Provider helps the User handle requests from data subjects (access, rectification, erasure) and meet obligations under Art. 32 to 36 GDPR. The Provider will notify the User of any security breach concerning this data without undue delay.',
          'Termination: after the account is closed, the Provider deletes the data within 30 days unless the law requires it to be kept. The User can export it at any time before closing the account.',
          'Audit: on request, the Provider will provide the information needed to demonstrate compliance with these obligations and allow a reasonable audit by prior agreement.',
          'User’s obligations: the User is responsible for having a legal basis for entering their clients’ data and for informing them about its processing.',
        ]} />
      </LegalSection>

      <LegalSection title="10. Intellectual property">
        <p>The software, design and content of the Fakturo service are protected by copyright and belong to the Provider. Using the service does not give the User any ownership of the software, only a licence to use it to the extent set out in these terms.</p>
        <p style={{ marginTop: 12 }}>Data and documents that the User enters into or creates in the service (invoices, client data, etc.) remain the User’s property and can be exported at any time.</p>
      </LegalSection>

      <LegalSection title="11. Out-of-court dispute resolution">
        <p>If a dispute cannot be resolved directly, a consumer may file a proposal for out-of-court dispute resolution with the Czech Trade Inspection Authority (<a href="https://coi.gov.cz/informace-o-adr/" target="_blank" rel="noopener noreferrer" style={link}>coi.gov.cz</a>).</p>
      </LegalSection>

      <LegalSection title="12. Changes to these terms">
        <p>The Provider may reasonably change these terms, in particular in connection with changes to the scope of the service or to legislation. The User will be informed of material changes by email or a notice in the app at least 14 days in advance. The current version is always available on this page.</p>
      </LegalSection>

      <LegalSection title="13. Final provisions">
        <p>These terms are governed by the laws of the Czech Republic. The <Link href="/gdpr" style={link}>Privacy policy</Link> is an integral part of the contractual relationship.</p>
      </LegalSection>
    </LegalDocument>
  )
}
