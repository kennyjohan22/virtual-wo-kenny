function buildTemplates(workspace, context) {
  const recommendations = context.getRecommendations(workspace, context.getMetrics(workspace));
  const payment = context.getPaymentItems(workspace)[0];
  const rsvpGuests = workspace.guests.filter((guest) => guest.rsvpStatus === "Not Responded").slice(0, 3);
  const vendor =
    workspace.vendors.find((item) => ["Negotiating", "Shortlisted", "Contacted"].includes(item.vendorStatus)) ||
    workspace.vendors[0];

  return [
    {
      title: "Vendor payment reminder",
      body: payment
        ? `Hi ${payment.vendor || "Vendor"}, kami mau konfirmasi pembayaran untuk ${payment.title}. Sisa pembayaran ${context.formatCurrency(payment.remaining)} dengan jatuh tempo ${context.formatDate(payment.dueDate)}. Mohon info invoice dan rekening pembayaran ya. Terima kasih.`
        : "Hi Vendor, kami mau konfirmasi jadwal pembayaran berikutnya. Mohon kirim invoice dan detail rekening pembayaran ya. Terima kasih.",
    },
    {
      title: "RSVP reminder",
      body: `Hi, kami mau reminder RSVP untuk acara pernikahan ${workspace.profile.brideName} dan ${workspace.profile.groomName} pada ${context.formatDate(workspace.profile.weddingDate)}. Mohon konfirmasi kehadiran dan jumlah pax ya. Terima kasih.`,
    },
    {
      title: "Partner task reminder",
      body: recommendations[0]
        ? `Reminder Digitalis: ${recommendations[0].title}. ${recommendations[0].reason}. Yuk kita bereskan hari ini supaya persiapan tetap on track.`
        : "Reminder Digitalis: yuk cek board hari ini dan selesaikan task yang paling dekat deadline-nya.",
    },
    {
      title: "Vendor follow-up",
      body: vendor
        ? `Hi ${vendor.contactPerson || vendor.name}, kami follow up untuk paket ${vendor.packageName || vendor.category}. Mohon update quotation, availability, dan next step kontraknya ya. Terima kasih.`
        : "Hi Vendor, kami follow up quotation dan availability untuk tanggal wedding kami. Mohon update next step-nya ya. Terima kasih.",
    },
    {
      title: "Family guest list reminder",
      body: `Hi keluarga, boleh bantu final check list tamu? Saat ini masih ada ${rsvpGuests.length} tamu yang belum respon di contoh data. Mohon kirim nama final, nomor WhatsApp, dan jumlah pax supaya undangan bisa dirapikan.`,
    },
  ];
}

function WhatsAppPage({ context }) {
  const workspace = context.activeWorkspace();
  const templates = buildTemplates(workspace, context);

  async function copyMessage(index) {
    const textarea = document.getElementById(`waTemplate${index}`);
    await navigator.clipboard.writeText(textarea.value);
    context.toast("WhatsApp message copied.");
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <p className="panel-label">Indonesia-ready reminders</p>
          <h2>Copyable WhatsApp templates</h2>
        </div>
      </div>
      <div className="whatsapp-grid">
        {templates.map((template, index) => (
          <article className="message-card" key={template.title}>
            <h3>{template.title}</h3>
            <textarea id={`waTemplate${index}`} data-template-index={index} defaultValue={template.body}></textarea>
            <button className="secondary-btn" type="button" onClick={() => copyMessage(index)}>
              Copy Message
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

export { WhatsAppPage };
