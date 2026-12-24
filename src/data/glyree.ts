import type { Product, Project } from "./types";

const products: Product[] = [
  {
    id: "talking-tablet", no: 1, brand: "sm", name: "The Talking Tablet Chit Pad", line: "Each piece names a patient problem and says how it helps", tag: "Tablet, drawer, chits",
    use: "The doctor writes today's sugar on a chit. The patient takes it home as a record.",
    features: ["Three puzzle pieces that spell Gly, S and M", "Drawer with “My Sugar Today” chits", "Pen holder, doctor's photo, name and specialty"],
    special: ["The tablet talks", "Each piece asks about one patient problem, then says how its medicine helps."],
    cabin: ["In the doctor's cabin", "Three problems, three answers, one tablet: a quick reminder at every consultation."],
    controls: [
      { key: "design", kind: "choice", label: "Design", options: [{ value: "pen", label: "Pen" }, { value: "doctor", label: "Doctor caricature" }, { value: "bell", label: "Next-patient bell" }] },
      { key: "ring", kind: "press", label: "Bell", button: "Ring the bell", when: ["design", "bell"] },
      { key: "drawer", kind: "range", label: "Drawer" },
    ],
    start: { design: "pen", drawer: 1, ring: 0 },
  },
  {
    id: "card-holder", no: 2, brand: "m", name: "The Question Card Holder", line: "Patients pick the question they have, and the doctor answers it", tag: "Tablet, tray, 5 cards",
    use: "The patient takes the card for their symptom, reads the back and scans for the full answer.",
    features: ["Two-part tablet for the two molecules, Gly and M", "Clear tray for about 30 pocket-size cards", "Doctor's photo, name and specialty"],
    special: ["Real patient questions", "Each card asks what patients ask, such as “Why am I always thirsty?”"],
    cabin: ["In the doctor's cabin", "The doctor hands over the right card and saves repeating the same advice."],
    controls: [
      { key: "card", kind: "choice", label: "Card", options: [{ value: "thirst", label: "Thirst" }, { value: "urine", label: "Urine" }, { value: "tired", label: "Tired" }, { value: "vision", label: "Vision" }, { value: "wound", label: "Wound" }] },
      { key: "turn", kind: "toggle", label: "Front card", on: "Put it back", off: "Lift and turn it over" },
    ],
    start: { card: "thirst", turn: false },
  },
  {
    id: "sugar-lamp", no: 3, brand: "sm", name: "The Sugar Cube Note Lamp", line: "Write one important reminder, and it glows on the doctor's desk", tag: "Beech, acrylic, LED",
    use: "Write a reminder or a quote on the clear front. Switch on the light and the words glow.",
    features: ["Clear acrylic cube with sugar-grain edges", "Wooden base with warm LED light", "Marker pen with an eraser on the cap"],
    special: ["The sugar cube", "The shape itself says sugar, the one thing Glyree-SM helps control."],
    cabin: ["In the doctor's cabin", "It is a gift worth keeping. The raised logo on the wood stays in view."],
    controls: [{ key: "text", kind: "text", label: "Write your own reminder", max: 48 }, { key: "light", kind: "toggle", label: "LED light", on: "Switch it off", off: "Switch it on" }],
    start: { text: "Check HbA1c every 3 months", light: true },
  },
  {
    id: "spinner", no: 4, brand: "m", name: "The Double Action Spinner", line: "One spin, two messages: what to do, and what not to do", tag: "12 areas, 2 pointers",
    use: "The patient spins the red ring. The doctor explains the pair it shows.",
    features: ["12 areas: 6 dos and 6 don'ts", "Doctor's photo in the centre", "Name and specialty on top"],
    special: ["Double action", "Each do sits opposite its don't, so the pointers always match."],
    cabin: ["In the doctor's cabin", "Two molecules, two actions, two pointers: a daily reminder of Glyree-M."],
    controls: [{ key: "spin", kind: "press", label: "Red ring", button: "Spin it" }],
    start: { spin: 0 },
  },
  {
    id: "magic-mug", no: 5, brand: "sm", name: "The Family Magic Mug", line: "Add something hot, and the doctor's family appears", tag: "Ceramic, heat reveal",
    use: "The mug is black when cold. Hot coffee, tea or water reveals the full design.",
    features: ["Large family photo on both sides", "A different family quote on each side", "Light green and orange gradient"],
    special: ["Three joined pieces", "The ring has three puzzle pieces, like the three molecules in Glyree-SM."],
    cabin: ["In the doctor's day", "Every hot drink reveals the family and the Glyree-SM name again."],
    controls: [{ key: "show", kind: "choice", label: "Mugs", options: [{ value: "two", label: "Both sides" }, { value: "one", label: "One mug" }] }, { key: "hot", kind: "toggle", label: "Coffee", on: "Let it go cold", off: "Pour hot coffee" }],
    start: { show: "two", hot: true },
  },
  {
    id: "tent-card", no: 6, brand: "m", name: "The Sugar Test Tent Card", line: "Patient education and test strips, together in one card", tag: "Card, strip pocket",
    use: "The card faces the patient during the sugar test. The strips are ready in its pocket.",
    features: ["Doctor's photo, name and specialty", "Steps before the test, habits for home", "Cut-out card pocket for sealed strips"],
    special: ["Turn the card", "The back shows what the test result means, level by level."],
    cabin: ["In the doctor's cabin", "The doctor reaches for it at every sugar test, and sees Glyree-M."],
    controls: [{ key: "take", kind: "toggle", label: "Test strips", on: "Put it back", off: "Pull one strip" }],
    start: { take: false },
  },
  {
    id: "first-dream", no: 7, brand: "sm", name: "My First Dream", line: "The doctor, as the hero of a childhood dream", tag: "8-inch acrylic cut-out",
    use: "The doctor uploads a photo and names a first dream. We turn it into a desk stand.",
    features: ["Caricature with the doctor's own face", "Name, specialty and a personal line", "8-inch printed acrylic cut-out"],
    special: ["Three in one", "Three joined ribbons lift the plane, like the three medicines in Glyree-SM."],
    cabin: ["In the doctor's cabin", "Visitors see the dream. The doctor sees Glyree-SM on the back, every day."],
    controls: [], start: {},
  },
  {
    id: "special-days", no: 8, brand: "both", name: "The Special Days Frame", line: "One frame for the doctor, eight days to celebrate in 2027", tag: "Frame, metal, gold",
    use: "The frame stays on the desk or wall. A new personalised design arrives for each day.",
    features: ["Doctor's photo, name and specialty", "A different idea for each of 8 days", "Photo frame, metal plate, gold plaque"],
    special: ["It keeps changing", "Eight reasons to visit, and each time the doctor sees something new."],
    cabin: ["In the doctor's cabin", "It celebrates the doctor first, so it earns a place all year."],
    controls: [
      { key: "day", kind: "choice", label: "Day in 2027", options: [
        { value: "obesity", label: "4 Mar Obesity" }, { value: "kidney", label: "11 Mar Kidney" }, { value: "health", label: "7 Apr Health" }, { value: "bp", label: "17 May BP" },
        { value: "doctors", label: "1 Jul Doctors" }, { value: "heart", label: "29 Sep Heart" }, { value: "sight", label: "14 Oct Sight" }, { value: "diabetes", label: "14 Nov Diabetes" }] },
      { key: "fold", kind: "range", label: "Fold the plaque", when: ["day", "diabetes"] },
    ],
    start: { day: "doctors", fold: 0 },
  },
];

export const glyree: Project = {
  slug: "glyreebrandplan", name: "GlyreeBrandPlan", client: "Ipca", brands: "Glyree-SM and Glyree-M",
  about: "Eight personalised products that keep the two diabetes brands on the doctor's desk every day.", products,
};
