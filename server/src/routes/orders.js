const { Router } = require('express');
const { randomUUID } = require('crypto');
const { getOrders, getOrderById, addOrder, updateOrder } = require('../data/orders');

const router = Router();

router.get('/', (_req, res) => {
  res.json(getOrders());
});

router.get('/:id', (req, res) => {
  const order = getOrderById(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

router.post('/', (req, res) => {
  const order = { id: randomUUID(), createdAt: new Date().toISOString(), ...req.body };
  res.status(201).json(addOrder(order));
});

router.patch('/:id', (req, res) => {
  const order = updateOrder(req.params.id, req.body);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

module.exports = router;
