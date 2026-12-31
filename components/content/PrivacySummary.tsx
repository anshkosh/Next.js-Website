const rows = [
  ["Account", "Name, email, credentials and sessions to create and secure your account", "Until account deletion, subject to legal retention"],
  ["Startup submission", "Profile, team, links, media and contact details for review and publication", "Until deletion, subject to legal retention"],
  ["Comments", "Name, email and text for moderation and replies", "Until removed, subject to legal retention"],
  ["Contact form", "Contact details and message to respond", "[Confirm contact-message retention period]"],
  ["Beta requests", "Name, email, note, startup and consent record to route requests", "Pending 90 days, approved 180 days, with closed records subject to housekeeping"],
  ["Newsletter", "Email and consent records to confirm and send updates", "Withdrawn or unconfirmed records up to 180 days"],
  ["Votes and cookies", "Visitor identifier and votes to remember voting and prevent abuse", "Vote cookie up to one year, optional referral cookie up to 30 days"],
  ["Page speed and errors", "Page, timing, browser and error information for monitoring", "[Confirm Grafana retention period]"],
  ["Founder calls", "Name, email and booking answers to arrange a call", "[Confirm Calendly retention period]"],
  ["Backups", "Local database dumps and encrypted off-site copies for recovery", "Local and encrypted off-site dumps have no automatic purge. [Confirm retention policy]"],
];

export default function PrivacySummary() {
  return <section className="mb-8">
    <h2 className="mb-3 font-heading text-2xl font-bold">Data, purposes and retention</h2>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm text-gray-700">
      <thead><tr>{["Record", "Purpose", "Retention"].map(label => <th key={label} scope="col" className="border-b p-2">{label}</th>)}</tr></thead>
      <tbody>{rows.map(([record, purpose, retention]) => <tr key={record}>
        <th scope="row" className="border-b p-2 align-top">{record}</th>
        <td className="border-b p-2 align-top">{purpose}</td><td className="border-b p-2 align-top">{retention}</td>
      </tr>)}</tbody>
    </table></div>
  </section>;
}
