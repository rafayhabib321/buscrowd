// DEMO DATA. Everything here is made up so the frontend works without a backend.
// Stop coordinates are approximate. Shapes follow docs/API.md.
const minsAgo = (m) => new Date(Date.now() - m * 60000).toISOString()

export const db = {
  stops: [
    { id: 'stop_saddar', name: 'Saddar', lat: 24.8607, lng: 67.01 },
    { id: 'stop_numaish', name: 'Numaish', lat: 24.8731, lng: 67.0336 },
    { id: 'stop_nursery', name: 'Nursery', lat: 24.8645, lng: 67.0636 },
    { id: 'stop_drigh', name: 'Drigh Road', lat: 24.8927, lng: 67.0866 },
    { id: 'stop_stargate', name: 'Star Gate', lat: 24.8913, lng: 67.1281 },
    { id: 'stop_shahfaisal', name: 'Shah Faisal', lat: 24.887, lng: 67.156 },
    { id: 'stop_malir', name: 'Malir Halt', lat: 24.8928, lng: 67.1996 },
    { id: 'stop_tower', name: 'Tower', lat: 24.8478, lng: 67.0089 },
    { id: 'stop_liaq', name: 'Liaquatabad', lat: 24.904, lng: 67.043 },
    { id: 'stop_nipa', name: 'Nipa', lat: 24.915, lng: 67.078 },
    { id: 'stop_gulshan', name: 'Gulshan Chowrangi', lat: 24.921, lng: 67.099 },
  ],
  routes: [
    {
      id: 'route_r1',
      code: 'R1',
      origin: 'Saddar',
      destination: 'Malir',
      headsign: 'Towards Malir',
      active: true,
      stops: [
        'stop_saddar',
        'stop_numaish',
        'stop_nursery',
        'stop_drigh',
        'stop_stargate',
        'stop_shahfaisal',
        'stop_malir',
      ],
    },
    {
      id: 'route_r2',
      code: 'R2',
      origin: 'Tower',
      destination: 'Gulshan',
      headsign: 'Towards Gulshan',
      active: true,
      stops: ['stop_tower', 'stop_numaish', 'stop_liaq', 'stop_nipa', 'stop_gulshan'],
    },
    {
      id: 'route_r7',
      code: 'R7',
      origin: 'Saddar',
      destination: 'Malir',
      headsign: 'Towards Malir',
      active: true,
      stops: ['stop_saddar', 'stop_numaish', 'stop_drigh', 'stop_shahfaisal', 'stop_malir'],
    },
    {
      id: 'route_r9',
      code: 'R9',
      origin: 'Saddar',
      destination: 'Malir',
      headsign: 'Towards Malir',
      active: true,
      stops: ['stop_saddar', 'stop_nursery', 'stop_stargate', 'stop_malir'],
    },
  ],
  buses: [
    { id: 'bus_101', code: 'BUS-101', route: 'route_r1', direction: 'Towards Malir' },
    { id: 'bus_103', code: 'BUS-103', route: 'route_r1', direction: 'Towards Malir' },
    { id: 'bus_207', code: 'BUS-207', route: 'route_r2', direction: 'Towards Gulshan' },
    { id: 'bus_212', code: 'BUS-212', route: 'route_r2', direction: 'Towards Gulshan' },
    { id: 'bus_715', code: 'BUS-715', route: 'route_r7', direction: 'Towards Malir' },
    { id: 'bus_901', code: 'BUS-901', route: 'route_r9', direction: 'Towards Malir' },
  ],
  // Append-only update log. `undone` hides an update after a conductor undo.
  updates: [
    { id: 'upd_1', bus: 'bus_101', level: 'empty', nearStop: 'stop_numaish', conductor: 'user_imran', createdAt: minsAgo(2), undone: false },
    { id: 'upd_2', bus: 'bus_103', level: 'full', nearStop: 'stop_nursery', conductor: 'user_ahmed', createdAt: minsAgo(5), undone: false },
    { id: 'upd_3', bus: 'bus_103', level: 'half', nearStop: 'stop_saddar', conductor: 'user_ahmed', createdAt: minsAgo(35), undone: false },
    { id: 'upd_4', bus: 'bus_103', level: 'empty', nearStop: 'stop_saddar', conductor: 'user_ahmed', createdAt: minsAgo(70), undone: false },
    { id: 'upd_5', bus: 'bus_207', level: 'half', nearStop: 'stop_liaq', conductor: 'user_hina', createdAt: minsAgo(4), undone: false },
    { id: 'upd_6', bus: 'bus_212', level: 'overloaded', nearStop: 'stop_nipa', conductor: 'user_kamran', createdAt: minsAgo(47), undone: false },
    { id: 'upd_7', bus: 'bus_715', level: 'half', nearStop: 'stop_drigh', conductor: 'user_zain', createdAt: minsAgo(8), undone: false },
    { id: 'upd_8', bus: 'bus_901', level: 'empty', nearStop: 'stop_stargate', conductor: 'user_noman', createdAt: minsAgo(40), undone: false },
  ],
  users: [
    { id: 'user_admin', name: 'Admin', email: 'admin@buscrowd.demo', password: 'demo1234', role: 'admin', status: 'approved', assignedBus: null },
    { id: 'user_ahmed', name: 'Ahmed Khan', email: 'ahmed@buscrowd.demo', password: 'demo1234', role: 'conductor', status: 'approved', assignedBus: 'bus_103' },
    { id: 'user_imran', name: 'Imran Shah', email: 'imran@buscrowd.demo', password: 'demo1234', role: 'conductor', status: 'approved', assignedBus: 'bus_101' },
    { id: 'user_hina', name: 'Hina Farooq', email: 'hina@buscrowd.demo', password: 'demo1234', role: 'conductor', status: 'approved', assignedBus: 'bus_207' },
    { id: 'user_kamran', name: 'Kamran Ali', email: 'kamran@buscrowd.demo', password: 'demo1234', role: 'conductor', status: 'approved', assignedBus: 'bus_212' },
    { id: 'user_zain', name: 'Zain Malik', email: 'zain@buscrowd.demo', password: 'demo1234', role: 'conductor', status: 'approved', assignedBus: 'bus_715' },
    { id: 'user_noman', name: 'Noman Raza', email: 'noman@buscrowd.demo', password: 'demo1234', role: 'conductor', status: 'approved', assignedBus: 'bus_901' },
    { id: 'user_bilal', name: 'Bilal Raza', email: 'bilal@buscrowd.demo', password: 'demo1234', role: 'conductor', status: 'pending', assignedBus: null, requestedBus: 'BUS-207', createdAt: minsAgo(300) },
    { id: 'user_sana', name: 'Sana Iqbal', email: 'sana@buscrowd.demo', password: 'demo1234', role: 'conductor', status: 'pending', assignedBus: null, requestedBus: 'BUS-212', createdAt: minsAgo(200) },
    { id: 'user_omar', name: 'Omar Siddiqui', email: 'omar@buscrowd.demo', password: 'demo1234', role: 'conductor', status: 'pending', assignedBus: null, requestedBus: 'BUS-715', createdAt: minsAgo(90) },
  ],
  // Flags the server would raise on its own (two devices on one bus).
  // "No update for 45 minutes" is worked out from the update log below.
  extraFlags: [{ bus: 'BUS-103', reason: 'MULTIPLE_DEVICES', lastUpdateAt: minsAgo(5) }],
}
