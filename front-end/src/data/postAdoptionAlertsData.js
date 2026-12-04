export function buildSupportTutorWhatsAppUrl(alert, ongName = 'VoluntariadPET') {
  const digits = String(alert?.whatsappNumber ?? '').replace(/\D/g, '')
  const cleanOng = String(ongName ?? '').trim() || 'VoluntariadPET'
  const message = `Olá, ${alert?.tutorName || 'tutor(a)'}! Aqui é da equipe de pós-adoção de ${cleanOng}. Recebemos seu alerta sobre ${alert?.petName || 'seu pet'} (Dia ${alert?.adoptionDay ?? 1} da adoção) e estamos aqui para acolher e ajudar vocês.`
  return digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`
}
