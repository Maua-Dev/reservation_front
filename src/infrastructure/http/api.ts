import { environments } from '@/utils/env/enviroments'
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean }

let refreshPromise: Promise<string> | null = null

async function refreshAccessToken(): Promise<string> {
  // Evita vários 401 em paralelo dispararem vários /refresh
  if (!refreshPromise) {
    refreshPromise = axios
      .post<{ access_token: string }>(
        `${environments.apiUrl.replace(/\/$/, '')}/refresh`,
        {},
        { withCredentials: true }
      )
      .then((res) => {
        const accessToken = res.data.access_token
        localStorage.setItem('accessToken', accessToken)
        return accessToken
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

function attachAuthHeader(config: InternalAxiosRequestConfig) {
  const token = localStorage.getItem('accessToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
}

async function handleUnauthorized(error: AxiosError) {
  const config = error.config as RetriableConfig | undefined
  const status = error.response?.status

  if (!config || status !== 401 || config._retry) {
    return Promise.reject(error)
  }

  // Não tenta refresh em cima do próprio /refresh ou /login
  const url = config.url ?? ''
  if (url.includes('refresh') || url.includes('login')) {
    return Promise.reject(error)
  }

  config._retry = true
  try {
    const accessToken = await refreshAccessToken()
    config.headers.Authorization = `Bearer ${accessToken}`
    return axios.request(config)
  } catch (refreshError) {
    localStorage.removeItem('accessToken')
    return Promise.reject(refreshError)
  }
}

export const api = axios.create({
  baseURL: environments.apiUrl,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true
})

export const bookingsApi = axios.create({
  baseURL: environments.bookingsurl,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true
})

export const alertsApi = axios.create({
  baseURL: environments.alertsurl,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true
})

api.interceptors.request.use(attachAuthHeader)
bookingsApi.interceptors.request.use(attachAuthHeader)
alertsApi.interceptors.request.use(attachAuthHeader)

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    console.log(`Intercepted error: ${(error as AxiosError).message}`)
    return handleUnauthorized(error as AxiosError)
  }
)

bookingsApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    console.log(`Intercepted error: ${(error as AxiosError).message}`)
    return handleUnauthorized(error as AxiosError)
  }
)

alertsApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    console.log(`Intercepted error: ${(error as AxiosError).message}`)
    return handleUnauthorized(error as AxiosError)
  }
)
