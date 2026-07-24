import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { SupportTicket } from '../models/SupportTicket';

export const createTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.create({
    user: req.user!._id,
    subject: req.body.subject,
    priority: req.body.priority,
    messages: [{ sender: req.user!._id, body: req.body.message, at: new Date() }],
  });
  res.status(201).json({ success: true, data: { ticket } });
});

export const myTickets = asyncHandler(async (req, res) => {
  const items = await SupportTicket.find({ user: req.user!._id }).sort({ updatedAt: -1 });
  res.json({ success: true, data: { items } });
});

export const allTickets = asyncHandler(async (_req, res) => {
  const items = await SupportTicket.find().sort({ updatedAt: -1 }).populate('user', 'name email').populate('assignedTo', 'name');
  res.json({ success: true, data: { items } });
});

export const reply = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findById(req.params.id);
  if (!ticket) throw ApiError.notFound('Ticket not found');
  const isStaff = ['admin', 'support'].includes(req.user!.role);
  if (!isStaff && String(ticket.user) !== String(req.user!._id)) throw ApiError.forbidden();
  ticket.messages.push({ sender: req.user!._id, body: req.body.message, at: new Date() });
  if (isStaff && ticket.status === 'open') ticket.status = 'in_progress';
  await ticket.save();
  res.json({ success: true, data: { ticket } });
});

export const updateTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findById(req.params.id);
  if (!ticket) throw ApiError.notFound('Ticket not found');
  if (req.body.status) ticket.status = req.body.status;
  if (req.body.assignedTo) ticket.assignedTo = req.body.assignedTo;
  if (req.body.priority) ticket.priority = req.body.priority;
  await ticket.save();
  res.json({ success: true, data: { ticket } });
});
