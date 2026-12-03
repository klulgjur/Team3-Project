export default {
  name: 'landing-page-component',
  template: /* html */ `
    <section class="page-card welcome-page">
      <h1>Welcome to Trip Planner</h1>
      <p class="welcome-intro">Plan your trips and keep your itinerary in one place.</p>
      <router-link to="/welcome/login" class="app-button app-button-primary">Log In</router-link>
    </section>
  `,
};
