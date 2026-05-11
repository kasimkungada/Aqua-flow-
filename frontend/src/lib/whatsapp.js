// Generate WhatsApp message bodies that use the business name from settings.

export function billMessage({ businessName, customerName, monthLabel, totalJars, monthAmount, prevDue, grandTotal, currency = "₹" }) {
  const lines = [
    `Namaskar ${customerName} ji! 🙏`,
    `${businessName} - Water Delivery Bill`,
    ``,
    `📅 Month: ${monthLabel}`,
    `🫙 Total Jars: ${totalJars}`,
    `💰 Amount: ${currency}${monthAmount}`,
    `⏳ Previous Due: ${currency}${prevDue}`,
    `📊 Total Payable: ${currency}${grandTotal}`,
    ``,
    `Please pay by 5 tarikh.`,
    `Thank you! 🙏`,
    `- ${businessName}`,
  ];
  return lines.join("\n");
}

export function deliveryConfirmMessage({ businessName, customerName, jars, amount, currency = "₹" }) {
  const lines = [
    `✅ ${businessName} - Jar Delivered!`,
    ``,
    `Namaskar ${customerName} ji 🙏`,
    `Aapke ${jars} jar safely deliver ho gaye hain.`,
    `Aaj ki rashi: ${currency}${amount}`,
    ``,
    `Dhanyavaad! 🙏`,
    `- ${businessName}`,
  ];
  return lines.join("\n");
}

export function paymentReminderMessage({ businessName, customerName, dueAmount, currency = "₹" }) {
  const lines = [
    `Namaskar ${customerName} ji 🙏`,
    `${businessName} ki taraf se reminder.`,
    ``,
    `Aapke account par ${currency}${dueAmount} ka payment baki hai.`,
    `Kripaya jaldi se chukta karein.`,
    ``,
    `Dhanyavaad! 🙏`,
    `- ${businessName}`,
  ];
  return lines.join("\n");
}

export function normalisePhone(raw) {
  const digits = (raw || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return digits;
}

export function openWhatsApp(phone, text) {
  const p = normalisePhone(phone);
  if (!p) return false;
  const url = `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank");
  return true;
}
