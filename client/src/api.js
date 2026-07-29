import axios from 'axios';

const api = axios.create({ baseURL: '/api', timeout: 60_000 });

export const health            = ()        => api.get('/health').then((r) => r.data);
export const listBuildings     = ()        => api.get('/buildings').then((r) => r.data.buildings);
export const getTelemetry      = (id, hrs) => api.get('/telemetry', { params: { buildingId: id, hours: hrs } }).then((r) => r.data);
export const getAnomalies      = (id)      => api.get('/anomalies', { params: { buildingId: id } }).then((r) => r.data);
export const getWeather        = (id)      => api.get('/weather',   { params: { buildingId: id } }).then((r) => r.data);
export const getTariff         = (id)      => api.get('/tariffs',   { params: { buildingId: id } }).then((r) => r.data);
export const getHvac           = (id)      => api.get('/hvac',      { params: { buildingId: id } }).then((r) => r.data);
export const listDevices       = (id)      => api.get('/devices',   { params: id ? { buildingId: id } : {} }).then((r) => r.data.devices);
export const getActions        = ()        => api.get('/actions').then((r) => r.data.actions);
export const postIotAction     = (body)    => api.post('/iot/action', body).then((r) => r.data);
export const simulate          = (params)  => api.get('/simulate', { params }).then((r) => r.data);
export const chat              = (msgs)    => api.post('/chat', { messages: msgs }).then((r) => r.data);

export default api;
