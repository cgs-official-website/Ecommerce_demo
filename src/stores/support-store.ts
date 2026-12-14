import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SupportTicket, TicketMessage, TicketStatus } from '@/types/admin'

/**
 * Shared support-ticket store — customer submissions and admin replies live in
 * the same list, so replies appear for the customer in the same browser.
 */

interface SupportState {
  tickets: SupportTicket[]
  createTicket: (input: {
    customerName: string
    customerEmail: string
    customerId?: string
    subject: string
    category: SupportTicket['category']
    priority?: SupportTicket['priority']
    relatedOrderId?: string
    message: string
  }) => SupportTicket
  reply: (ticketId: string, author: TicketMessage['author'], authorName: string, text: string) => void
  setStatus: (ticketId: string, status: TicketStatus) => void
  setPriority: (ticketId: string, priority: SupportTicket['priority']) => void
}

function seedTickets(): SupportTicket[] {
  const now = Date.now()
  const d = (h: number) => new Date(now - h * 3600 * 1000).toISOString()
  return [
    {
      id: 'TKT-DEMO-001',
      customerId: 'acc-demo',
      customerName: 'Demo Customer',
      customerEmail: 'user@ecommerce.demo',
      subject: 'Where is my order EC-SEED-004?',
      category: 'order',
      priority: 'medium',
      relatedOrderId: 'EC-SEED-004',
      status: 'in-progress',
      createdAt: d(50),
      updatedAt: d(3),
      messages: [
        { id: 'm1', author: 'customer', authorName: 'Demo Customer', text: 'My smartwatch order was shipped 3 days ago but tracking has not updated. Can you check?', at: d(50) },
        { id: 'm2', author: 'support', authorName: 'Store Administrator', text: 'Hi! Thanks for reaching out. I have escalated this to our logistics partner — tracking should refresh within 24 hours. We will keep you posted.', at: d(3) },
      ],
    },
    {
      id: 'TKT-DEMO-002',
      customerId: 'acc-customer-2',
      customerName: 'Aarav Sharma',
      customerEmail: 'aarav@example.com',
      subject: 'Refund for cancelled order',
      category: 'payment',
      priority: 'high',
      relatedOrderId: 'EC-SEED-008',
      status: 'awaiting-customer',
      createdAt: d(80),
      updatedAt: d(10),
      messages: [
        { id: 'm1', author: 'customer', authorName: 'Aarav Sharma', text: 'I cancelled order EC-SEED-008 last week — when will the card refund be processed?', at: d(80) },
        { id: 'm2', author: 'support', authorName: 'Store Administrator', text: 'The refund has been initiated (simulated). Card refunds typically take 5–7 business days. Could you confirm the last 4 digits of the card used?', at: d(10) },
      ],
    },
    {
      id: 'TKT-DEMO-003',
      customerName: 'Guest shopper',
      customerEmail: 'guest@example.com',
      subject: 'Do you deliver to Pune?',
      category: 'delivery',
      priority: 'low',
      status: 'resolved',
      createdAt: d(140),
      updatedAt: d(120),
      messages: [
        { id: 'm1', author: 'customer', authorName: 'Guest shopper', text: 'Do you deliver to Pune, Maharashtra 411001?', at: d(140) },
        { id: 'm2', author: 'support', authorName: 'Store Administrator', text: 'Yes — Pune is fully serviceable with 3–5 day standard delivery and free shipping above ₹499.', at: d(120) },
      ],
    },
  ]
}

let ticketSeq = 0

export const useSupportStore = create<SupportState>()(
  persist(
    (set) => ({
      tickets: seedTickets(),

      createTicket: (input) => {
        const now = new Date().toISOString()
        const ticket: SupportTicket = {
          id: `TKT-${Date.now().toString(36).toUpperCase()}${(ticketSeq++).toString(36)}`,
          customerId: input.customerId,
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          subject: input.subject,
          category: input.category,
          priority: input.priority ?? 'medium',
          relatedOrderId: input.relatedOrderId || undefined,
          status: 'open',
          createdAt: now,
          updatedAt: now,
          messages: [
            {
              id: `m-${Date.now().toString(36)}`,
              author: 'customer',
              authorName: input.customerName,
              text: input.message,
              at: now,
            },
          ],
        }
        set((s) => ({ tickets: [ticket, ...s.tickets] }))
        return ticket
      },

      reply: (ticketId, author, authorName, text) =>
        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  updatedAt: new Date().toISOString(),
                  // A support reply moves the ticket to awaiting-customer unless closed/resolved.
                  status:
                    t.status === 'closed' || t.status === 'resolved'
                      ? t.status
                      : author === 'support'
                        ? 'awaiting-customer'
                        : 'in-progress',
                  messages: [
                    ...t.messages,
                    {
                      id: `m-${Date.now().toString(36)}-${t.messages.length}`,
                      author,
                      authorName,
                      text,
                      at: new Date().toISOString(),
                    },
                  ],
                }
              : t,
          ),
        })),

      setStatus: (ticketId, status) =>
        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId ? { ...t, status, updatedAt: new Date().toISOString() } : t,
          ),
        })),

      setPriority: (ticketId, priority) =>
        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId ? { ...t, priority, updatedAt: new Date().toISOString() } : t,
          ),
        })),
    }),
    {
      name: 'ecom.support',
      version: 1,
      partialize: (s) => ({ tickets: s.tickets }),
      merge: (persisted, current) => ({
        ...current,
        tickets: (persisted as { tickets?: SupportTicket[] } | undefined)?.tickets ?? current.tickets,
      }),
    },
  ),
)
