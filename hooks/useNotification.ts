'use client'

import { useEffect, useCallback, useRef } from 'react'

export function useNotification() {
  const permissionRef = useRef<NotificationPermission>('default')

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return
    permissionRef.current = Notification.permission
  }, [])

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !('Notification' in window)) return false

    if (Notification.permission === 'granted') {
      permissionRef.current = 'granted'
      return true
    }

    if (Notification.permission === 'denied') return false

    const result = await Notification.requestPermission()
    permissionRef.current = result
    return result === 'granted'
  }, [])

  const sendNotification = useCallback((title: string, options?: { body?: string; tag?: string; icon?: string }) => {
    if (permissionRef.current !== 'granted') return

    // Use service worker notification if available (works in background)
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready.then((reg) => {
        reg.showNotification(title, {
          body: options?.body || '',
          icon: options?.icon || '/icon-192.svg',
          badge: '/icon.svg',
          tag: options?.tag || 'safora-alert',
        } as NotificationOptions)
      })
    } else {
      // Fallback to regular notification
      new Notification(title, {
        body: options?.body || '',
        icon: options?.icon || '/icon-192.svg',
        tag: options?.tag || 'safora-alert',
      })
    }
  }, [])

  return { requestPermission, sendNotification }
}
