
const API_TOKEN = "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIxNDQ4NmI1NGQ5ZGMzNTllZDViY2QwNWRlNzQ3MjA5NyIsIm5iZiI6MTcyNjQ2NzQ4OS45NjIsInN1YiI6IjY2ZTdjZGExMzc2OGE3M2Y4ZDkxYjYwNCIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.NSPNSkm6LgvKTCUIhI_FVzfdeJoSz10lgw_n44ULGhE";

const API_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";

const movieGrid = document.querySelector(".movie-grid");
const searchBox = document.querySelector(".search-box");
const genresButton = document.querySelector(".genres-btn");
const genresMenu = document.querySelector(".genres-menu");

const homePage = document.querySelector("#home-page");
const detailsPage = document.querySelector("#details-page");
const detailsContent = document.querySelector(".details-content");
const backButton = document.querySelector(".back-button");

let genres = [];
let selectedGenre = null;
let searchTimer;
let lastRequest = null;

// API Request

async function apiRequest(url) {
    const response = await fetch(`${API_URL}${url}`, {
        headers: {
            Authorization: `Bearer ${API_TOKEN}`,
            "Content-Type": "application/json"
        }
    });

    if (!response.ok) {
        throw new Error("Failed to fetch data");
    }

    return await response.json();
}

// Fetch Genres

async function fetchGenres() {
    const data = await apiRequest("/genre/movie/list?language=en-US");

    genres = data.genres;

    displayGenres();
}

// Display Genres

function displayGenres() {
    genresMenu.textContent = "";

    genres.forEach(genre => {
        const button = document.createElement("button");

        button.className = "genre-option";
        button.textContent = genre.name;
        button.dataset.id = genre.id;

        genresMenu.appendChild(button);
    });
}

// Loading Skeleton

function showLoading() {
    movieGrid.textContent = "";

    for (let i = 0; i < 20; i++) {
        const skeleton = document.createElement("div");
        skeleton.className = "movie-card skeleton";

        const poster = document.createElement("div");
        poster.className = "skeleton-poster";

        const details = document.createElement("div");
        details.className = "movie-details";

        const title = document.createElement("div");
        title.className = "skeleton-text";

        const genre = document.createElement("div");
        genre.className = "skeleton-text";

        const rating = document.createElement("div");
        rating.className = "skeleton-text";

        const button = document.createElement("div");
        button.className = "skeleton-button";

        details.append(title, genre, rating, button);
        skeleton.append(poster, details);

        movieGrid.appendChild(skeleton);
    }
}

// Error Message

function showError(message, container, retryFunction) {
    container.textContent = "";

    const errorMessage = document.createElement("p");
    errorMessage.className = "error-message";
    errorMessage.textContent = message;

    const retryButton = document.createElement("button");
    retryButton.className = "retry-button";
    retryButton.textContent = "Try Again";
    retryButton.type = "button";

    retryButton.addEventListener("click", retryFunction);

    container.append(errorMessage, retryButton);
}

// Prepare Movie Data

function prepareMovieData(movie) {
    const movieGenres = movie.genre_ids.map(genreId => {
        const foundGenre = genres.find(genre => {
            return genre.id === genreId;
        });

        return foundGenre ? foundGenre.name : "Unknown Genre";
    });

    const poster = movie.poster_path
        ? `${IMAGE_URL}${movie.poster_path}`
        : "";

    return {
        id: movie.id,
        title: movie.title,
        genres: movieGenres,
        rating: movie.vote_average,
        poster: poster
    };
}

// Display Movies

function displayMovies(movies) {
    movieGrid.textContent = "";

    if (movies.length === 0) {
        movieGrid.textContent = "No movies found.";
        return;
    }

    movies.forEach(movie => {
        const movieCard = document.createElement("div");
        movieCard.className = "movie-card";

        const posterContainer = document.createElement("div");
        posterContainer.className = "movie-poster";

        if (movie.poster) {
            const posterImage = document.createElement("img");

            posterImage.src = movie.poster;
            posterImage.alt = `${movie.title} poster`;
            posterImage.loading = "lazy";

            posterImage.addEventListener("error", () => {
                posterImage.remove();
                posterContainer.textContent = "Poster unavailable";
            });

            posterContainer.appendChild(posterImage);
        } else {
            posterContainer.textContent = "Poster unavailable";
        }

        const movieDetails = document.createElement("div");
        movieDetails.className = "movie-details";

        const title = document.createElement("h3");
        title.textContent = movie.title;

        const genre = document.createElement("p");
        genre.textContent = movie.genres.join(", ");

        const rating = document.createElement("p");
        rating.textContent = `⭐ ${movie.rating.toFixed(1)}`;

        const button = document.createElement("button");
        button.textContent = "View Details";
        button.type = "button";

        button.addEventListener("click", () => {
            fetchMovieDetails(movie.id);
        });

        movieDetails.append(title, genre, rating, button);

        movieCard.append(posterContainer, movieDetails);

        movieGrid.appendChild(movieCard);
    });
}

// Fetch Popular Movies, Search and Genres

async function fetchMovies() {
    showLoading();

    try {
        let url = "/movie/popular?language=en-US&page=1";

        if (lastRequest && lastRequest.query) {
            url = `/search/movie?query=${encodeURIComponent(lastRequest.query)}&language=en-US&page=1`;
        } else if (selectedGenre) {
            url = `/discover/movie?with_genres=${selectedGenre}&language=en-US&page=1&sort_by=popularity.desc`;
        }

        const data = await apiRequest(url);

        const preparedMovies = data.results.map(movie => {
            return prepareMovieData(movie);
        });

        displayMovies(preparedMovies);

    } catch (error) {
        console.error("Error loading movies:", error);

        showError(
            "Unable to load movies. Please try again.",
            movieGrid,
            fetchMovies
        );
    }
}

// Search Movies

searchBox.addEventListener("input", () => {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {
        lastRequest = {
            query: searchBox.value.trim()
        };

        selectedGenre = null;

        fetchMovies();
    }, 500);
});

// Open Genres Menu

genresButton.addEventListener("click", () => {
    genresMenu.classList.toggle("active");
});

// Select Genre

genresMenu.addEventListener("click", event => {
    if (event.target.classList.contains("genre-option")) {
        selectedGenre = event.target.dataset.id;

        searchBox.value = "";

        lastRequest = null;

        genresMenu.classList.remove("active");

        fetchMovies();
    }
});

// Fetch Movie Details

async function fetchMovieDetails(movieId) {
    homePage.hidden = true;
    detailsPage.hidden = false;

    detailsContent.textContent = "";

    const loading = document.createElement("div");
    loading.className = "details-loading";

    detailsContent.appendChild(loading);

    try {
        const movie = await apiRequest(
            `/movie/${movieId}?append_to_response=credits&language=en-US`
        );

        displayMovieDetails(movie);

        window.scrollTo(0, 0);

    } catch (error) {
        console.error("Error loading movie details:", error);

        showError(
            "Unable to load movie details. Please try again.",
            detailsContent,
            () => fetchMovieDetails(movieId)
        );
    }
}

// Display Movie Details

function displayMovieDetails(movie) {
    detailsContent.textContent = "";

    const title = document.createElement("h1");
    title.className = "details-title";
    title.textContent = movie.title;

    const meta = document.createElement("p");
    meta.className = "details-meta";

    const year = movie.release_date
        ? movie.release_date.substring(0, 4)
        : "Unknown";

    const duration = movie.runtime
        ? `${movie.runtime} min`
        : "Unknown";

    meta.textContent = `${year}  •  ${movie.adult ? "R" : "PG-13"}  •  ${duration}`;

    const main = document.createElement("div");
    main.className = "details-main";

    const poster = document.createElement("img");
    poster.className = "details-poster";
    poster.alt = `${movie.title} poster`;

    if (movie.poster_path) {
        poster.src = `${IMAGE_URL}${movie.poster_path}`;
    }

    const info = document.createElement("div");
    info.className = "details-info";

    const genre = document.createElement("p");
    genre.innerHTML = "<strong>Genre: </strong>";

    const genreNames = movie.genres.map(item => item.name);
    genre.append(document.createTextNode(genreNames.join(", ")));

    const overview = document.createElement("p");
    overview.className = "details-overview";
    overview.textContent = movie.overview || "No description available.";

    const director = movie.credits.crew.find(person => {
        return person.job === "Director";
    });

    const writers = movie.credits.crew.filter(person => {
        return person.job === "Writer" ||
            person.job === "Screenplay";
    });

    const directorText = document.createElement("p");
    directorText.innerHTML = "<strong>Director: </strong>";
    directorText.append(
        document.createTextNode(director ? director.name : "Unknown")
    );

    const writerText = document.createElement("p");
    writerText.innerHTML = "<strong>Writers: </strong>";

    writerText.append(
        document.createTextNode(
            writers.length
                ? writers.map(person => person.name).join(", ")
                : "Unknown"
        )
    );

    const rating = document.createElement("p");
    rating.textContent = `⭐ Rating: ${movie.vote_average.toFixed(1)}`;

    info.append(
        genre,
        overview,
        directorText,
        writerText,
        rating
    );

    main.append(poster, info);

    const castSection = document.createElement("section");
    castSection.className = "cast-section";

    const castTitle = document.createElement("h2");
    castTitle.textContent = "Cast";

    const castGrid = document.createElement("div");
    castGrid.className = "cast-grid";

    const cast = movie.credits.cast.slice(0, 10);

    cast.forEach(person => {
        const card = document.createElement("div");
        card.className = "cast-card";

        const image = document.createElement("img");

        if (person.profile_path) {
            image.src = `${IMAGE_URL}${person.profile_path}`;
        }

        image.alt = person.name;
        image.loading = "lazy";

        image.addEventListener("error", () => {
            image.remove();
        });

        const name = document.createElement("p");
        name.textContent = person.name;

        const character = document.createElement("p");
        character.textContent = person.character;

        card.append(image, name, character);

        castGrid.appendChild(card);
    });

    castSection.append(castTitle, castGrid);

    detailsContent.append(title, meta, main, castSection);
}

// Back to Movies

backButton.addEventListener("click", () => {
    detailsPage.hidden = true;
    homePage.hidden = false;

    window.scrollTo(0, 0);
});

// Start Application

async function startApp() {
    showLoading();

    try {
        await fetchGenres();
        await fetchMovies();

    } catch (error) {
        console.error("Error starting application:", error);

        showError(
            "Unable to load application. Please try again.",
            movieGrid,
            startApp
        );
    }
}

startApp();
