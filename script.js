const products = [
  {name:"Engineering Drawing Kit",category:"Drawing",price:250,condition:"Good condition",seller:"Demo student",emoji:"📐",tone:"blue-bg",detail:"A basic drawing instrument set for engineering graphics. Sample listing for demonstration."},
  {name:"Mechanics Practical Kit",category:"Mechanics",price:400,condition:"Like new",seller:"Demo student",emoji:"⚙️",tone:"peach-bg",detail:"A sample mechanics practical kit. Check the included components with the seller before exchange."},
  {name:"Arduino Starter Kit",category:"Robotics",price:650,condition:"Used",seller:"Demo student",emoji:"🤖",tone:"lilac-bg",detail:"A sample beginner electronics and robotics kit. Components and condition should be verified."},
  {name:"Engineering Mathematics Book",category:"Books",price:180,condition:"Good condition",seller:"Demo student",emoji:"📚",tone:"yellow-bg",detail:"A sample academic book listing. Confirm edition and syllabus match before buying."},
  {name:"Gear & Pulley Set",category:"Mechanics",price:300,condition:"Used",seller:"Demo student",emoji:"⛭",tone:"green-bg",detail:"A sample gear and pulley set for practical learning. Inspect parts before purchase."},
  {name:"Drawing Board Set",category:"Drawing",price:350,condition:"Good condition",seller:"Demo student",emoji:"📏",tone:"blue-bg",detail:"A sample drawing board and accessories listing."}
];
let selectedCategory = "All";
const grid = document.getElementById("productGrid");
const search = document.getElementById("searchInput");
const empty = document.getElementById("emptyState");

function renderProducts(){
  const term = search.value.trim().toLowerCase();
  const visible = products.filter(p => (selectedCategory === "All" || p.category === selectedCategory) &&
    (p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term)));
  grid.innerHTML = visible.map(p => `
    <article class="product-card">
      <div class="product-visual ${p.tone}"><span class="condition">${p.condition}</span>${p.emoji}</div>
      <div class="product-info">
        <span class="product-type">${p.category}</span>
        <h3>${p.name}</h3>
        <p class="product-meta">Listed by ${p.seller} · Demo listing</p>
        <div class="product-bottom"><span class="price">₹${p.price}</span><button class="details-button" data-name="${p.name}">View details ↗</button></div>
      </div>
    </article>`).join("");
  empty.hidden = visible.length !== 0;
  document.getElementById("listingTitle").textContent = selectedCategory === "All" ? "Recently listed" : `${selectedCategory} listings`;
}
document.querySelectorAll(".category").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".category").forEach(b => b.classList.remove("active"));
  button.classList.add("active");
  selectedCategory = button.dataset.category;
  renderProducts();
}));
search.addEventListener("input", renderProducts);

grid.addEventListener("click", event => {
  const button = event.target.closest(".details-button");
  if (!button) return;
  const p = products.find(item => item.name === button.dataset.name);
  alert(`${p.name}\nPrice: ₹${p.price}\nCondition: ${p.condition}\n\n${p.detail}\n\nDemo only: seller contact and transactions are not connected.`);
});

const dialog = document.getElementById("listingDialog");
["sellTop","sellHero","sellBottom"].forEach(id => document.getElementById(id).addEventListener("click", () => {
  document.getElementById("formMessage").textContent = "";
  dialog.showModal();
}));
document.getElementById("listingForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const name = data.get("item");
  const price = Number(data.get("price"));
  document.getElementById("formMessage").textContent = `Preview ready: ${name} · ₹${price}. This is a front-end demo; the listing is not saved online.`;
});
renderProducts();
