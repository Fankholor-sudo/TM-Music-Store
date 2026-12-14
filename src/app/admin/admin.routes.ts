import { Routes } from '@angular/router';
import { adminGuard } from './guards/admin.guard';
import { AdminLayoutComponent } from './layout/admin-layout.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [adminGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/admin-dashboard/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
        title: 'Console — MusoHive',
      },
      {
        path: 'products',
        loadComponent: () => import('./pages/admin-product-list/admin-product-list.component').then((m) => m.AdminProductListComponent),
        title: 'Products — Console',
      },
      {
        path: 'products/new',
        loadComponent: () => import('./pages/admin-product-form/admin-product-form.component').then((m) => m.AdminProductFormComponent),
        title: 'New product — Console',
      },
      {
        path: 'products/edit/:id',
        loadComponent: () => import('./pages/admin-product-form/admin-product-form.component').then((m) => m.AdminProductFormComponent),
        title: 'Edit product — Console',
      },
      {
        path: 'orders',
        loadComponent: () => import('./pages/admin-order-list/admin-order-list.component').then((m) => m.AdminOrderListComponent),
        title: 'Orders — Console',
      },
      {
        path: 'orders/:id',
        loadComponent: () => import('./pages/admin-order-detail/admin-order-detail.component').then((m) => m.AdminOrderDetailComponent),
        title: 'Order — Console',
      },
    ],
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/admin-login/admin-login.component').then((m) => m.AdminLoginComponent),
    title: 'Sign in — Console',
  },
];
