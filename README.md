# MusoHive

**An Online Music Accessories Store Built with Angular**

## About the Project

MusoHive is a web-based e-commerce application designed to provide customers with an online platform for exploring music accessories. The project focuses on delivering a modern, user-friendly shopping experience with a responsive interface and a structured approach to managing application data.

The application is built with Angular and Angular Material, with Supabase providing backend services.

## [Preview Live Demo](https://tm-music-store.vercel.app/)
<img width="1512" height="828" alt="Screenshot 2026-10-13 at 11 31 25" src="https://github.com/user-attachments/assets/0ec8f45c-a158-44b6-a8d1-c4c9bf83052f" />

## Features

* **Product Browsing:** Explore music accessories through an online storefront.
* **Modern User Interface:** Clean and intuitive interface built with Angular Material.
* **Responsive Design:** Designed to provide a usable experience across different screen sizes.
* **Backend Integration:** Uses Supabase for backend and data services.
* **TypeScript Development:** Uses TypeScript for structured, maintainable application code.

*Note: Confirm each feature against the current implementation before publishing.*

## Technologies Used

* **Angular** — Frontend framework.
* **TypeScript** — Application programming language.
* **Angular Material** — UI components.
* **Supabase** — Backend services and data integration.
* **RxJS** — Reactive programming.
* **HTML5 and CSS** — Page structure and styling.
* **npm / Yarn** — Package management.
* **Vercel** — Deployment platform.

## Getting Started

### Prerequisites

* Node.js
* npm or Yarn
* Supabase configuration, if required

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/Fankholor-sudo/TM-Music-Store.git
   ```

2. Navigate to the project directory:

   ```bash
   cd <MusoHiveDir>
   ```

3. Install dependencies:

   ```bash
   yarn install
   ```

4. Start the development server:

   ```bash
   yarn start
   ```

5. Open the local URL displayed in your terminal, usually `http://localhost:4200`.

### Production Build

Run the following command to build the application:

```bash
yarn build
```

## Backend Configuration

MusoHive uses Supabase for backend integration. Configure the required Supabase project URL and public client key using the project's existing environment configuration.

Never commit private keys, service-role keys, or other secrets to the repository.

## Deployment

The application is deployed through Vercel. To deploy your own version, connect the GitHub repository to Vercel and configure the appropriate build settings and environment variables.

## Project Objectives

* Develop an online storefront for music accessories.
* Apply modern frontend development practices using Angular and TypeScript.
* Integrate backend services using Supabase.
* Build a responsive and user-friendly interface.
* Gain practical experience in application development and deployment.

### Devwlopment Live supabase Push
   ```bash
   npx supabase functions deploy name-of-function
   ```
   ```bash
   npx supabase secrets set SECRETE_KEY=YOUR_SECRET_KEY
   ```
   ```bash
   npx supabase secrets list
   ```

## Author

**Fankholor**

* GitHub: [@Fankholor-sudo](https://github.com/Fankholor-sudo)
