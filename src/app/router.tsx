import { createBrowserRouter } from 'react-router-dom'
import { AuthGuard } from '@/app/AuthGuard'
import { CatchAllRedirect } from '@/app/CatchAllRedirect'
import { RouteErrorPage } from '@/app/RouteErrorPage'
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { LoginPage2 } from '@/pages/LoginPage2'
import { WarehouseCreatePage } from '@/pages/WarehouseCreatePage'
import { WarehouseDetailPage } from '@/pages/WarehouseDetailPage'
import { WarehouseAddItemPage } from '@/pages/WarehouseAddItemPage'
import { WarehouseAddMasterPage } from '@/pages/WarehouseAddMasterPage'
import { ContainerDetailPage } from '@/pages/ContainerDetailPage'
import { ItemEditPage } from '@/pages/ItemEditPage'
import { ExportPhotoPage } from '@/pages/ExportPhotoPage/ExportPhotoPage'
import { OAuthCallbackPage } from '@/pages/OAuthCallbackPage'
import { PrivacyPolicyPage } from '@/pages/LegalPage/PrivacyPolicyPage'
import { TermsPage } from '@/pages/LegalPage/TermsPage'

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/login/2',
    element: <LoginPage2 />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/legal/privacy',
    element: <PrivacyPolicyPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/legal/terms',
    element: <TermsPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/auth/callback/vk',
    element: <OAuthCallbackPage provider="vk" />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/auth/callback/yandex',
    element: <OAuthCallbackPage provider="yandex" />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: '/export/photos/:token',
    element: <ExportPhotoPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    element: <AuthGuard />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: '/',
        element: <HomePage />,
      },
      {
        path: '/warehouses/new',
        element: <WarehouseCreatePage />,
      },
      {
        path: '/warehouses/:id',
        element: <WarehouseDetailPage />,
      },
      {
        path: '/warehouses/:id/add-item',
        element: <WarehouseAddItemPage />,
      },
      {
        path: '/warehouses/:id/add/:kind',
        element: <WarehouseAddMasterPage />,
      },
      {
        path: '/warehouses/:id/containers/:containerId',
        element: <ContainerDetailPage />,
      },
      {
        path: '/items/:id/edit',
        element: <ItemEditPage />,
      },
    ],
  },
  {
    path: '*',
    element: <CatchAllRedirect />,
  },
])
