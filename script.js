// Movie Database (Demo Data)

const movies = [
    {
        name: "Dune: Part Two",
        genre: "Sci-Fi",
        rating: "8.8",
        image: "https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg"
    },
    {
        name: "Oppenheimer",
        genre: "Drama",
        rating: "8.5",
        image: "https://image.tmdb.org/t/p/w500/ptpr0kGAckfQkJeJItsy6KL3eTA.jpg"
    },
    {
        name: "Spider-Man",
        genre: "Action",
        rating: "8.7",
        image: "https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg"
    },
    {
        name: "Barbie",
        genre: "Comedy",
        rating: "7.0",
        image: "https://image.tmdb.org/t/p/w500/iuFNMS8U5cb6xfzi51Dbkovj7vM.jpg"
    },
    {
        name: "The Batman",
        genre: "Action",
        rating: "7.8",
        image: "https://image.tmdb.org/t/p/w500/74xTEgt7R36Fpooo50r9T25onhq.jpg"
    },
    {
        name: "Elemental",
        genre: "Drama",
        rating: "7.0",
        image: "https://image.tmdb.org/t/p/w500/4Y1WNkd88JAmBkU3xL9d6f7y7.jpg"
    },
    {
        name: "Top Gun Maverick",
        genre: "Action",
        rating: "8.2",
        image: "https://image.tmdb.org/t/p/w500/62HCnUTziyWcpDaBO2i1DX17ljH.jpg"
    },
    {
        name: "Free Guy",
        genre: "Comedy",
        rating: "7.1",
        image: "https://image.tmdb.org/t/p/w500/xmbU4JTUm8rsdtn7Y3Fcm30GpeT.jpg"
    }
];

let selectedMovie = "";
let selectedSeats = [];
let currentFilter = "All";

// Display movies on homepage

function displayMovies() {

    const grid = document.getElementById("movieGrid");
    const search = document.getElementById("search").value.toLowerCase();

    const filteredMovies = movies.filter(movie => {

        const matchesGenre =
            currentFilter === "All" ||
            movie.genre === currentFilter;

        const matchesSearch =
            movie.name.toLowerCase().includes(search);

        return matchesGenre && matchesSearch;
    });

    grid.innerHTML = "";

    if (filteredMovies.length === 0) {
        grid.innerHTML = "<p>No movies found.</p>";
        return;
    }

    filteredMovies.forEach(movie => {

        grid.innerHTML += `
            <div class="movie-card">

                <img src="${movie.image}"
                     alt="${movie.name}"
                     onerror="this.style.background='#343b50'">

                <div class="movie-info">

                    <h3>${movie.name}</h3>

                    <p>
                        ${movie.genre} |
                        ⭐ ${movie.rating}
                    </p>

                    <button onclick="bookMovie('${movie.name}')">
                        BOOK NOW
                    </button>

                </div>
            </div>
        `;
    });
}

// Filter movies by genre

function filterMovies(genre) {

    currentFilter = genre;

    displayMovies();
}

// Open booking window

function bookMovie(movieName) {

    selectedMovie = movieName;
    selectedSeats = [];

    document.getElementById("selectedMovie").innerText =
        "Booking: " + movieName;

    document.getElementById("confirmation").innerHTML = "";

    document.getElementById("bookingModal").style.display = "block";

    generateSeats();
}

// Close booking window

function closeBooking() {

    document.getElementById("bookingModal").style.display = "none";
}

// Generate theatre seats

function generateSeats() {

    const seatContainer = document.getElementById("seats");

    seatContainer.innerHTML = "";

    const bookedSeats = [3, 8, 14, 21, 29, 38];

    for (let i = 1; i <= 48; i++) {

        const seat = document.createElement("button");

        seat.className = "seat";
        seat.innerText = i;

        if (bookedSeats.includes(i)) {

            seat.classList.add("booked");
            seat.disabled = true;

        } else {

            seat.onclick = function () {
                selectSeat(i, seat);
            };
        }

        seatContainer.appendChild(seat);
    }
}

// Select or deselect seats

function selectSeat(number, element) {

    if (selectedSeats.includes(number)) {

        selectedSeats = selectedSeats.filter(
            seat => seat !== number
        );

        element.classList.remove("selected");

    } else {

        if (selectedSeats.length >= 6) {
            alert("You can select maximum 6 seats.");
            return;
        }

        selectedSeats.push(number);
        element.classList.add("selected");
    }

    updatePrice();
}

// Calculate ticket price

function updatePrice() {

    const total = selectedSeats.length * 220;

    document.getElementById("seatCount").innerText =
        selectedSeats.length;

    document.getElementById("total").innerText = total;
}

// Confirm booking

function confirmBooking() {

    if (selectedSeats.length === 0) {

        alert("Please select at least one seat.");
        return;
    }

    const date = document.getElementById("date").value;
    const theatre = document.getElementById("theatre").value;
    const time = document.getElementById("time").value;

    const total = selectedSeats.length * 220;

    const bookingID = Math.floor(
        100000 + Math.random() * 900000
    );

    document.getElementById("confirmation").innerHTML = `

        <h2>Booking Successful! 🎉</h2>

        <p><b>Booking ID:</b> ${bookingID}</p>

        <p><b>Movie:</b> ${selectedMovie}</p>

        <p><b>Date:</b> ${date}</p>

        <p><b>Theatre:</b> ${theatre}</p>

        <p><b>Showtime:</b> ${time}</p>

        <p><b>Seats:</b> ${selectedSeats.join(", ")}</p>

        <p><b>Total Amount:</b> ₹${total}</p>

        <p>Enjoy your movie! 🍿</p>
    `;

    document.getElementById("confirmation")
        .scrollIntoView({ behavior: "smooth" });
}

// Load movies when website opens

displayMovies();
