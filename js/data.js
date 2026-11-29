/* CampusConnect prototype: fixed lists and sample data.
   Everything in sampleUsers and sampleListings is made-up example data for the demo. */
window.CC_DATA = {
  college: { name: "PICT", domain: "ms.pict.edu" },

  branches: ["Computer", "IT", "E&TC", "AI & DS", "ECE"],

  years: [
    { id: "FY", label: "First year (FY)", sems: [1, 2] },
    { id: "SY", label: "Second year (SY)", sems: [3, 4] },
    { id: "TY", label: "Third year (TY)", sems: [5, 6] },
    { id: "Final", label: "Final year", sems: [7, 8] }
  ],

  conditions: [
    { id: "like-new", label: "Like new", meaning: "No marks or highlights, tight binding, cover looks new." },
    { id: "good", label: "Good", meaning: "Light pencil marks or highlights on a few pages. All pages intact." },
    { id: "fair", label: "Fair", meaning: "Notes and highlighting on many pages and a worn cover, but every page is readable." },
    { id: "heavily-used", label: "Heavily used", meaning: "Heavy notes, loose binding or a torn cover, but no pages missing." }
  ],

  meetups: ["Library reading hall", "Canteen", "Main gate", "Department corridor", "Ground-floor lobby"],

  // Book list used to suggest titles and fill in details on the sell form
  catalogue: [
    { title: "Let Us C", author: "Yashavant Kanetkar", subject: "C Programming for Problem Solving", year: "FY", sem: 1 },
    { title: "Programming in ANSI C", author: "E. Balagurusamy", subject: "C Programming for Problem Solving", year: "FY", sem: 1 },
    { title: "Higher Engineering Mathematics", author: "B. S. Grewal", subject: "Engineering Mathematics", year: "FY", sem: 1 },
    { title: "Concepts of Modern Physics", author: "Arthur Beiser", subject: "Quantum Physics", year: "FY", sem: 1 },
    { title: "Basic Electrical Engineering", author: "D. P. Kothari, I. J. Nagrath", subject: "Electrical Engineering", year: "FY", sem: 1 },
    { title: "Engineering Drawing", author: "N. D. Bhatt", subject: "Engineering Graphics", year: "FY", sem: 2 },
    { title: "Engineering Chemistry", author: "Jain & Jain", subject: "Engineering Chemistry", year: "FY", sem: 2 },
    { title: "Data Structures Using C", author: "Reema Thareja", subject: "Data Structures", year: "SY", sem: 3 },
    { title: "Discrete Mathematics and Its Applications", author: "Kenneth H. Rosen", subject: "Discrete Mathematics", year: "SY", sem: 3 },
    { title: "Digital Design", author: "M. Morris Mano", subject: "Digital Electronics", year: "SY", sem: 3 },
    { title: "Operating System Concepts", author: "Silberschatz, Galvin, Gagne", subject: "Operating Systems", year: "TY", sem: 5 },
    { title: "Database System Concepts", author: "Silberschatz, Korth, Sudarshan", subject: "Databases", year: "TY", sem: 5 },
    { title: "Computer Networks", author: "Andrew S. Tanenbaum", subject: "Computer Networks", year: "TY", sem: 6 },
    { title: "Artificial Intelligence: A Modern Approach", author: "Stuart Russell, Peter Norvig", subject: "Artificial Intelligence", year: "Final", sem: 7 }
  ],

  sampleUsers: [
    { id: "u1", name: "Aditi K.", email: "aditi.k@ms.pict.edu", branch: "Computer", year: "SY", sem: 3, verified: true, sample: true },
    { id: "u2", name: "Rohan P.", email: "rohan.p@ms.pict.edu", branch: "E&TC", year: "SY", sem: 3, verified: true, sample: true },
    { id: "u3", name: "Sneha M.", email: "sneha.m@ms.pict.edu", branch: "IT", year: "TY", sem: 5, verified: true, sample: true },
    { id: "u4", name: "Kunal D.", email: "kunal.d@ms.pict.edu", branch: "Computer", year: "SY", sem: 3, verified: true, sample: true },
    { id: "u5", name: "Priya S.", email: "priya.s@ms.pict.edu", branch: "AI & DS", year: "TY", sem: 5, verified: true, sample: true },
    { id: "u6", name: "Omkar J.", email: "omkar.j@ms.pict.edu", branch: "E&TC", year: "Final", sem: 7, verified: true, sample: true }
  ],

  // hoursAgo is turned into a real date when the demo data is first loaded
  sampleListings: [
    { id: "b1", type: "sell", category: "book", title: "Let Us C", author: "Yashavant Kanetkar", isbn: "",
      subject: "C Programming for Problem Solving", branch: "All branches", year: "FY", sem: 1, condition: "good",
      price: 180, negotiable: true, swapFor: "", meetup: "Library reading hall", sellerId: "u1", hoursAgo: 3,
      description: "Used for one semester. A few pencil notes in the pointers chapter. No missing pages." },
    { id: "b2", type: "sell", category: "book", title: "Higher Engineering Mathematics", author: "B. S. Grewal", isbn: "",
      subject: "Engineering Mathematics", branch: "All branches", year: "FY", sem: 1, condition: "fair",
      price: 350, negotiable: false, swapFor: "", meetup: "Canteen", sellerId: "u2", hoursAgo: 6,
      description: "Thick book, cover is a bit worn. Solved examples are highlighted, which helps before exams." },
    { id: "b3", type: "sell", category: "book", title: "Concepts of Modern Physics", author: "Arthur Beiser", isbn: "",
      subject: "Quantum Physics", branch: "All branches", year: "FY", sem: 1, condition: "like-new",
      price: 240, negotiable: true, swapFor: "", meetup: "Main gate", sellerId: "u3", hoursAgo: 10,
      description: "Bought it and hardly opened it. Clean pages." },
    { id: "b4", type: "swap", category: "book", title: "Basic Electrical Engineering", author: "D. P. Kothari, I. J. Nagrath", isbn: "",
      subject: "Electrical Engineering", branch: "All branches", year: "FY", sem: 1, condition: "good",
      price: 0, negotiable: false, swapFor: "Engineering Drawing by N. D. Bhatt", meetup: "Department corridor", sellerId: "u4", hoursAgo: 20,
      description: "Looking to swap for the Engineering Drawing book for my brother in first year." },
    { id: "b5", type: "sell", category: "material", title: "Casio fx-991ES Plus calculator", author: "", isbn: "",
      subject: "Scientific calculator", branch: "All branches", year: "Any", sem: "Any", condition: "good",
      price: 550, negotiable: true, swapFor: "", meetup: "Canteen", sellerId: "u5", hoursAgo: 26,
      description: "Allowed in university exams. Works perfectly, comes with its cover." },
    { id: "b6", type: "sell", category: "material", title: "Mini drafter and drawing kit", author: "", isbn: "",
      subject: "Engineering Graphics", branch: "All branches", year: "FY", sem: 2, condition: "fair",
      price: 300, negotiable: true, swapFor: "", meetup: "Ground-floor lobby", sellerId: "u6", hoursAgo: 30,
      description: "Mini drafter, compass set and clips. Everything you need for the drawing lab." },
    { id: "b7", type: "free", category: "material", title: "Lab coat (size M)", author: "", isbn: "",
      subject: "Chemistry lab", branch: "All branches", year: "FY", sem: "Any", condition: "good",
      price: 0, negotiable: false, swapFor: "", meetup: "Library reading hall", sellerId: "u3", hoursAgo: 34,
      description: "Free for any first-year student who needs it." },
    { id: "b8", type: "sell", category: "book", title: "Data Structures Using C", author: "Reema Thareja", isbn: "",
      subject: "Data Structures", branch: "Computer", year: "SY", sem: 3, condition: "good",
      price: 220, negotiable: true, swapFor: "", meetup: "Department corridor", sellerId: "u5", hoursAgo: 40,
      description: "Covers the whole syllabus. Some chapters have my notes in the margin." },
    { id: "b9", type: "sell", category: "book", title: "Discrete Mathematics and Its Applications", author: "Kenneth H. Rosen", isbn: "",
      subject: "Discrete Mathematics", branch: "Computer", year: "SY", sem: 3, condition: "like-new",
      price: 450, negotiable: true, swapFor: "", meetup: "Library reading hall", sellerId: "u6", hoursAgo: 52,
      description: "Indian edition, looks new." },
    { id: "b10", type: "sell", category: "book", title: "Operating System Concepts", author: "Silberschatz, Galvin, Gagne", isbn: "",
      subject: "Operating Systems", branch: "Computer", year: "TY", sem: 5, condition: "good",
      price: 500, negotiable: false, swapFor: "", meetup: "Main gate", sellerId: "u6", hoursAgo: 75,
      description: "The 'dinosaur book'. Good condition, no torn pages." },
    { id: "b11", type: "swap", category: "book", title: "Computer Networks", author: "Andrew S. Tanenbaum", isbn: "",
      subject: "Computer Networks", branch: "IT", year: "TY", sem: 6, condition: "fair",
      price: 0, negotiable: false, swapFor: "Database System Concepts", meetup: "Canteen", sellerId: "u3", hoursAgo: 98,
      description: "Highlighted in places. Want to swap for a DBMS book." },
    { id: "b12", type: "free", category: "book", title: "Engineering Chemistry", author: "Jain & Jain", isbn: "",
      subject: "Engineering Chemistry", branch: "All branches", year: "FY", sem: 2, condition: "heavily-used",
      price: 0, negotiable: false, swapFor: "", meetup: "Ground-floor lobby", sellerId: "u2", hoursAgo: 120,
      description: "Lots of notes inside, binding is loose. Free to a junior who needs it." }
  ]
};
