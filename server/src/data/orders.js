const orders = {
  ORD001: { id: 'ORD001', customer: 'Nalwoga Grace',    phone: '+256771234501', item: 'Office chair',        status: 'In transit',       eta: '2 days'   },
  ORD002: { id: 'ORD002', customer: 'Mukasa Brian',     phone: '+256782345602', item: 'Standing desk',       status: 'Delivered',        eta: null       },
  ORD003: { id: 'ORD003', customer: 'Akello Faith',     phone: '+256753456703', item: 'Laptop stand',        status: 'Processing',       eta: '4 days'   },
  ORD004: { id: 'ORD004', customer: 'Ochieng David',    phone: '+256704567804', item: 'Printer cartridge',   status: 'Cancelled',        eta: null       },
  ORD005: { id: 'ORD005', customer: 'Namukasa Sandra',  phone: '+256775678905', item: 'Ergonomic keyboard',  status: 'Ready for pickup', eta: 'Today'    },
  ORD006: { id: 'ORD006', customer: 'Tumwine Robert',   phone: '+256786789006', item: 'Monitor 24 inch',     status: 'In transit',       eta: '1 day'    },
  ORD007: { id: 'ORD007', customer: 'Auma Caroline',    phone: '+256757890107', item: 'USB hub 7-port',      status: 'Delivered',        eta: null       },
  ORD008: { id: 'ORD008', customer: 'Wasswa Emmanuel',  phone: '+256708901208', item: 'Webcam HD',           status: 'Processing',       eta: '3 days'   },
  ORD009: { id: 'ORD009', customer: 'Namutebi Lydia',   phone: '+256779012309', item: 'Desk lamp LED',       status: 'In transit',       eta: '2 days'   },
  ORD010: { id: 'ORD010', customer: 'Kiggundu Peter',   phone: '+256780123410', item: 'Mechanical keyboard', status: 'Ready for pickup', eta: 'Today'    },
  ORD011: { id: 'ORD011', customer: 'Joshua',           phone: '+256704073613', item: 'Gaming chair',        status: 'In transit',       eta: 'Tomorrow' },
  ORD012: { id: 'ORD012', customer: 'Teammate 1',       phone: '+256787711787', item: 'Dual monitor arm',    status: 'Processing',       eta: '3 days'   },
};

const getOrders    = () => Object.values(orders);
const getOrderById = (id) => orders[id] || null;
const addOrder     = (order) => { orders[order.id] = order; return order; };
const updateOrder  = (id, patch) => { if (!orders[id]) return null; orders[id] = { ...orders[id], ...patch }; return orders[id]; };

module.exports = { orders, getOrders, getOrderById, addOrder, updateOrder };
