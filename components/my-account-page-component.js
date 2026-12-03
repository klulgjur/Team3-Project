import { session } from '../session.js';

export default {
  name: 'my-account-page-component',
  setup() {
    const email = Vue.computed(() => session.user ? session.user.email : '');
    return { email };
  },
  template: /* html */ `
    <section class="page-card account-card">
      <h1>My Account</h1>
      <template v-if="email">
        <p>Email address</p>
        <p class="account-email">{{ email }}</p>
      </template>
    </section>
  `,
};