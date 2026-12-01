// 1. Our data: a list of items. Each item has a name, category, price and seller.
    var items = [
      { name: "Drawing Instrument Box", category: "Drawing Instruments", price: 300, seller: "Aarav" },
      { name: "Mini Drafter", category: "Drawing Instruments", price: 450, seller: "Sneha" },
      { name: "Mechanics Practical Kit", category: "Mechanics Kit", price: 600, seller: "Rohan" },
      { name: "Robotics Starter Kit", category: "Robotics Kit", price: 900, seller: "Meera" },
      { name: "Basic Mechanical Engineering Book", category: "Books", price: 180, seller: "Isha" }
    ];

    // 2. Show the items on the page (uses the search text and category)
    function showItems() {
      var text = document.getElementById("searchBox").value.toLowerCase();
      var category = document.getElementById("categoryBox").value;
      var html = "";

      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        var matchesText = item.name.toLowerCase().includes(text);
        var matchesCategory = (category === "All" || item.category === category);

        if (matchesText && matchesCategory) {
          html += '<div class="card" onclick="openPopup(' + i + ')">' +
                    '<h3>' + item.name + '</h3>' +
                    '<p>' + item.category + '</p>' +
                    '<p class="price">Rs. ' + item.price + '</p>' +
                  '</div>';
        }
      }

      if (html === "") { html = "<p>No items found.</p>"; }
      document.getElementById("itemList").innerHTML = html;
    }

    // 3. Open the popup with details of one item
    function openPopup(index) {
      var item = items[index];
      document.getElementById("popupBox").innerHTML =
        "<h2>" + item.name + "</h2>" +
        "<p>Category: " + item.category + "</p>" +
        "<p class='price'>Rs. " + item.price + "</p>" +
        "<p>Seller: " + item.seller + "</p>" +
        "<button onclick=\"alert('Message sent to seller (demo only)')\">Contact seller</button> " +
        "<button onclick=\"alert('Exchange request sent (demo only)')\">Request exchange</button>";
      document.getElementById("popup").style.display = "block";
    }

    // 4. Close the popup
    function closePopup() {
      document.getElementById("popup").style.display = "none";
    }

    // 5. Add a new item from the sell form
    function addItem(event) {
      event.preventDefault();   // stops the page from reloading
      items.push({
        name: document.getElementById("newName").value,
        category: document.getElementById("newCategory").value,
        price: document.getElementById("newPrice").value,
        seller: "You"
      });
      event.target.reset();
      showItems();
      alert("Item listed!");
    }

    // 6. Show the items when the page first opens
    showItems();
  
