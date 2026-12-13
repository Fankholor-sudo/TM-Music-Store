import { ApplicationConfig } from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { adminGuard } from './admin/guards/admin.guard';

import { HomeComponent } from '@/app/pages/home/home.component';
import { ShopComponent } from '@/app/pages/shop/shop.component';
import { ProductDetailComponent } from '@/app/pages/product-detail/product-detail.component';
import { AboutComponent } from '@/app/pages/about/about.component';
import { ContactComponent } from '@/app/pages/contact/contact.component';
import { SearchComponent } from '@/app/pages/search/search.component';
import { CategoryComponent } from '@/app/pages/category/category.component';
import { CartComponent } from '@/app/pages/cart/cart.component';
import { CheckoutComponent } from '@/app/pages/checkout/checkout.component';
import { PoliciesComponent } from '@/app/pages/policies/policies.component';

const routes = [
  { path: '', component: HomeComponent, title: 'MusoHive — Quality Music Accessories' },
  { path: 'shop', component: ShopComponent, title: 'Shop — MusoHive' },
  { path: 'categories/:slug', component: CategoryComponent, title: 'Category — MusoHive' },
  { path: 'products/:slug', component: ProductDetailComponent, title: 'Product — MusoHive' },
  { path: 'search', component: SearchComponent, title: 'Search — MusoHive' },
  { path: 'cart', component: CartComponent, title: 'Shopping Cart — MusoHive' },
  { path: 'checkout', component: CheckoutComponent, title: 'Checkout — MusoHive' },
  { path: 'about', component: AboutComponent, title: 'About — MusoHive' },
  { path: 'contact', component: ContactComponent, title: 'Contact — MusoHive' },
  { path: 'policies', component: PoliciesComponent, title: 'Store Policies | MusoHive' },
  {
    path: 'mh-console',
    loadChildren: () => import('@/app/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
    canActivate: [adminGuard],
  },
  { path: '**', redirectTo: '' },
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      routes, 
      withComponentInputBinding(), 
      withInMemoryScrolling({
        scrollPositionRestoration: 'top',
        anchorScrolling: 'enabled'
      })
    ),
    provideAnimations(),
    provideHttpClient(withFetch()),
  ],
};
