export function buildSupportTutorWhatsAppUrl(alert) {
  const message = `Olá, ${alert.tutorName}! Aqui é da equipe de pós-adoção do VoluntariadPET. Recebemos seu alerta sobre ${alert.petName} (Dia ${alert.adoptionDay} da adoção) e estamos aqui para acolher e ajudar vocês.`
  return `https://wa.me/${alert.whatsappNumber}?text=${encodeURIComponent(message)}`
}
