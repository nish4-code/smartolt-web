import * as React from 'react'

export type AppRoutePath =
  | '/resumen'
  | '/mapa'
  | '/tickets'
  | '/clientes'
  | '/trabajadores'
  | '/alertas'
  | '/cobertura'
  | '/configuracion'

export interface MapDeepLinkTarget {
  napId?: string | null
  onuId?: string | null
  lat?: number | null
  lng?: number | null
}

export interface RouteState {
  path: AppRoutePath
  search: string
  params: URLSearchParams
}

const VALID_ROUTES: readonly AppRoutePath[] = [
  '/resumen',
  '/mapa',
  '/tickets',
  '/clientes',
  '/trabajadores',
  '/alertas',
  '/cobertura',
  '/configuracion',
]

function normalizePath(pathname: string): AppRoutePath {
  const cleaned = pathname.replace(/\/+$/, '') || '/'
  if (VALID_ROUTES.includes(cleaned as AppRoutePath)) {
    return cleaned as AppRoutePath
  }
  return '/resumen'
}

function readLocationState(): RouteState {
  const path = normalizePath(window.location.pathname)
  const search = window.location.search
  return {
    path,
    search,
    params: new URLSearchParams(search),
  }
}

export function useAppRouter() {
  const [route, setRoute] = React.useState<RouteState>(() => {
    const initial = readLocationState()
    if (window.location.pathname === '/' || !VALID_ROUTES.includes(window.location.pathname as AppRoutePath)) {
      window.history.replaceState(null, '', `${initial.path}${initial.search}`)
    }
    return initial
  })

  React.useEffect(() => {
    const handlePopState = () => {
      setRoute(readLocationState())
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigate = React.useCallback(
    (
      path: AppRoutePath,
      query?: Record<string, string | number | null | undefined>,
      options?: { replace?: boolean },
    ) => {
      const searchParams = new URLSearchParams()
      if (query) {
        Object.entries(query).forEach(([key, value]) => {
          if (value !== null && value !== undefined && String(value).trim().length > 0) {
            searchParams.set(key, String(value))
          }
        })
      }

      const qs = searchParams.toString()
      const targetUrl = qs ? `${path}?${qs}` : path

      if (options?.replace) {
        window.history.replaceState(null, '', targetUrl)
      } else {
        window.history.pushState(null, '', targetUrl)
      }

      setRoute({
        path,
        search: qs ? `?${qs}` : '',
        params: searchParams,
      })
    },
    [],
  )

  const openOnMap = React.useCallback(
    (target: MapDeepLinkTarget) => {
      navigate('/mapa', {
        nap: target.napId ?? undefined,
        onu: target.onuId ?? undefined,
        lat: typeof target.lat === 'number' ? target.lat.toFixed(6) : undefined,
        lng: typeof target.lng === 'number' ? target.lng.toFixed(6) : undefined,
      })
    },
    [navigate],
  )

  return {
    route,
    navigate,
    openOnMap,
  }
}
