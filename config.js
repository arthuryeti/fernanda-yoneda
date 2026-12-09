/**
 * Profile & Links Configuration — Fernanda Yoneda
 * -------------------------------------------------------------
 * Edit this file directly, OR open the page and click "Customize"
 * (or add ?edit to your live URL) to edit visually and export a
 * fresh copy of this file.
 */
window.PROFILE_CONFIG = {
  // Choose from: "sage-linen", "oat-terracotta", "ivory-rose", "chalk-espresso"
  theme: "sage-linen",

  // Show the subtle "Customize" button automatically on local previews.
  // On a published site, you can always open the editor by adding ?edit to the URL.
  showEditButtonOnLive: false,

  profile: {
    name: "Fernanda Yoneda",
    handle: "@fernandayonneda",
    location: "Lisbon · In-Person & Live Online",
    bio: "Top Pilates instructor on ClassPass & Urban Sports Club. Mindful strength, mobility, and intentional movement — in studio in Lisbon or live online from anywhere.",
    highlights: ["Top Instructor · ClassPass", "Urban Sports Club", "Lisbon & Live Online"],
    // Replace with her photo file (e.g. "./avatar.jpg") or upload inside the visual editor
    avatar: "./avatar.svg",
    initials: "FY",
    verified: false
  },

  // Row of compact social icon buttons below the bio
  socials: [
    {
      id: "soc-1",
      label: "Instagram",
      icon: "instagram",
      url: "https://instagram.com/fernandayonneda",
      visible: true
    }
  ],

  // Main link cards (reorder or edit inside the visual editor)
  links: [
    {
      id: "link-1",
      title: "Book on ClassPass",
      subtitle: "In-person Pilates in Lisbon · Top-rated instructor (use my invite link)",
      url: "https://classpass.com/invite/KN1GAA7N16?placement=VenueDetails",
      icon: "calendar",
      featured: true,
      badge: "Top Rated",
      visible: true
    },
    {
      id: "link-2",
      title: "Book on Urban Sports Club",
      subtitle: "Join my in-person Pilates studio sessions in Lisbon",
      url: "https://www.urbansportsclub.com/pt/venues/31490",
      icon: "sparkles",
      featured: false,
      badge: "Top Rated",
      visible: true
    }
  ],

  // Dedicated Contact / Booking / Collabs card
  contact: {
    enabled: true,
    statusText: "Open for Lisbon & online bookings",
    title: "Private sessions & collabs",
    subtitle: "In-person 1:1s in Lisbon, live online sessions, studio pop-ups, retreats, or brand partnerships.",
    email: "hello@fernandayoneda.com",
    emailButtonLabel: "Book or inquire",
    dmUrl: "https://instagram.com/fernandayonneda",
    dmButtonLabel: "DM on Instagram"
  },

  footer: {
    note: "Fernanda Yoneda · Pilates in Lisbon & Live Online"
  }
};
