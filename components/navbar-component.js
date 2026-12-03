import { logOut } from '../data.js';
import { session } from '../session.js';

export default {
  name: 'navbar-component',
  setup() {
    const router = VueRouter.useRouter();

    function signOut() {
      logOut();
      session.user = null;
      session.error = '';
      router.push('/welcome');
    }

    return { session, signOut };
  },
  template: /* html */ `
    <header class="app-header">
      <div class="app-header-top">
        <span class="app-title">Trip Planner</span>
      </div>
      <nav class="app-header-nav" aria-label="Main navigation">
        <span v-if="session.isLoading" role="status">Loading session...</span>
        <span v-else-if="session.error" class="session-error" role="alert">{{ session.error }}</span>
        <router-link v-else-if="!session.user" to="/welcome/login">Log In</router-link>
        <template v-else>
          <router-link to="/mytrips">My Trips</router-link>
          <div class="app-header-nav-account-links">
            <router-link to="/myaccount">My Account</router-link>
            <button type="button" class="nav-logout" @click="signOut">Log Out</button>
          </div>
        </template>
      </nav>
    </header>
  `,
};
