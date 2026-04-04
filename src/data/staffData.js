const staffData = [
  {
    id: 1,
    name: "Ayesha Khan",
    email: "ayesha@beautifyhub.com",
    phone: "0301-1234567",
    skills: ["Bridal Makeup", "Hair Styling", "Facials"],
    services: ["Royal Bridal Makeup", "Luxury Hair Cut & Styling", "Gold Facial Treatment"],
    workingHours: "10:00 AM - 7:00 PM",
    breakTime: "1:00 PM - 2:00 PM",
    commission: 15,
    status: "active"
  },
  {
    id: 2,
    name: "Fatima Noor",
    email: "fatima@beautifyhub.com",
    phone: "0302-2345678",
    skills: ["Skin Care", "Facials", "Anti-Aging"],
    services: ["Gold Facial Treatment", "Deep Cleansing Facial", "Anti-Aging Skin Therapy"],
    workingHours: "9:00 AM - 6:00 PM",
    breakTime: "12:30 PM - 1:30 PM",
    commission: 12,
    status: "active"
  },
  {
    id: 3,
    name: "Sana Ali",
    email: "sana@beautifyhub.com",
    phone: "0303-3456789",
    skills: ["Nail Art", "Manicure", "Pedicure"],
    services: ["Luxury Nail Art", "Manicure & Pedicure Combo"],
    workingHours: "11:00 AM - 8:00 PM",
    breakTime: "2:00 PM - 3:00 PM",
    commission: 10,
    status: "active"
  },
  {
    id: 4,
    name: "Zara Sheikh",
    email: "zara@beautifyhub.com",
    phone: "0304-4567890",
    skills: ["Massage", "Aromatherapy", "Hot Stone"],
    services: ["Aromatherapy Massage", "Hot Stone Therapy"],
    workingHours: "10:00 AM - 7:00 PM",
    breakTime: "1:00 PM - 2:00 PM",
    commission: 12,
    status: "active"
  },
  {
    id: 5,
    name: "Hina Raza",
    email: "hina@beautifyhub.com",
    phone: "0305-5678901",
    skills: ["Hair Color", "Keratin", "Hair Spa"],
    services: ["Hair Color & Highlights", "Keratin Treatment", "Hair Spa Treatment"],
    workingHours: "9:30 AM - 6:30 PM",
    breakTime: "12:00 PM - 1:00 PM",
    commission: 14,
    status: "inactive"
  },
  {
    id: 6,
    name: "Maryam Bibi",
    email: "maryam@beautifyhub.com",
    phone: "0306-6789012",
    skills: ["Bridal Mehndi", "Party Makeup", "Lashes"],
    services: ["Bridal Mehndi Package", "Royal Bridal Makeup"],
    workingHours: "10:00 AM - 7:00 PM",
    breakTime: "1:30 PM - 2:30 PM",
    commission: 13,
    status: "active"
  }
];

export const leaveRequests = [
  { id: 1, staffId: 1, staffName: "Ayesha Khan", fromDate: "2026-04-01", toDate: "2026-04-03", reason: "Family wedding", status: "pending" },
  { id: 2, staffId: 2, staffName: "Fatima Noor", fromDate: "2026-03-28", toDate: "2026-03-29", reason: "Medical appointment", status: "approved" },
  { id: 3, staffId: 3, staffName: "Sana Ali", fromDate: "2026-04-10", toDate: "2026-04-12", reason: "Personal emergency", status: "rejected" },
  { id: 4, staffId: 4, staffName: "Zara Sheikh", fromDate: "2026-04-15", toDate: "2026-04-16", reason: "Eid celebration", status: "pending" }
];

export default staffData;
