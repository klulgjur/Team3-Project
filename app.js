import LandingPageComponent from './components/landing-page-component.js';
import LoginPageComponent from './components/login-page-component.js';
import MyTripsPageComponent from './components/my-trips-page-component.js';
import TripCreatePageComponent from './components/trip-create-page-component.js';
import TripEditPageComponent from './components/trip-edit-page-component.js';
import TripItineraryPageComponent from './components/trip-itinerary-page-component.js';
import DestinationCreatePageComponent from './components/destination-create-page-component.js';
import DestinationEditPageComponent from './components/destination-edit-page-component.js';
import MyAccountPageComponent from './components/my-account-page-component.js';
import AboutPageComponent from './components/about-page-component.js';
import NavbarComponent from './components/navbar-component.js';
import CollectionPageComponent from './components/collection-page-component.js';
import ItemDetailPageComponent from './components/item-detail-page-component.js';
import UnsavedChangesDialogComponent from './components/unsaved-changes-dialog-component.js';
import ConfirmationDialogComponent from './components/confirmation-dialog-component.js';
import UndoNotificationComponent from './components/undo-notification-component.js';
import { getItems } from './data.js';
import { loadSession, session } from './session.js';
import { confirmUnsavedNavigation } from './unsaved-changes.js';

const routes = [
  {
    path: '/',
    redirect: '/welcome',
  },
  {
    path: '/welcome',
    component: LandingPageComponent,
  },
  {
    path: '/welcome/login',
    component: LoginPageComponent,
  },
  {
    path: '/myaccount',
    component: MyAccountPageComponent,
  },
  {
    path: '/mytrips',
    component: MyTripsPageComponent,
  },
  {
    path: '/mytrips/new',
    component: TripCreatePageComponent,
  },
  {
    path: '/mytrips/:id/destination/new',
    component: DestinationCreatePageComponent,
  },
  {
    path: '/mytrips/:id/destination/:destinationId/edit',
    component: DestinationEditPageComponent,
  },
  {
    path: '/mytrips/:id/edit',
    component: TripEditPageComponent,
  },
  {
    path: '/mytrips/:id',
    component: TripItineraryPageComponent,
  },
  {
    path: '/about',
    component: AboutPageComponent,
  },
  {
    path: '/items',
    component: CollectionPageComponent,
  },
  {
    path: '/items/:id',
    component: ItemDetailPageComponent,
  },
];

const router = VueRouter.createRouter({
  history: VueRouter.createWebHashHistory(),
  routes,
});

router.beforeEach(async (to) => {
  if (to.path !== '/myaccount') {
    return true;
  }
  if (session.isLoading) {
    await loadSession();
  }
  if (!session.user) {
    return '/welcome/login';
  }
  return true;
});

router.beforeEach(confirmUnsavedNavigation);

const app = Vue.createApp({
  setup() {
    loadSession();

    const itemsStore = Vue.reactive({
      items: [],
      isLoading: true,
      error: '',
    });

    getItems()
      .then((items) => {
        itemsStore.items = items;
        itemsStore.error = '';
      })
      .catch(() => {
        itemsStore.error = 'There was a problem loading data.';
        itemsStore.items = [];
      })
      .finally(() => {
        itemsStore.isLoading = false;
      });

    Vue.provide('itemsStore', itemsStore);

    return {};
  },
});

app.component('navbar-component', NavbarComponent);
app.component('unsaved-changes-dialog-component', UnsavedChangesDialogComponent);
app.component('confirmation-dialog-component', ConfirmationDialogComponent);
app.component('undo-notification-component', UndoNotificationComponent);

app.use(router);
app.mount('#app');
