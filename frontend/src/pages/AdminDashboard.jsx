import { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, FileText, CheckCircle, AlertTriangle, Activity, MapPin, Trash2, Star } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix leaflet icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const formatDuration = (start, end) => {
  if (!start) return 'N/A';
  const startTime = new Date(start);
  const endTime = end ? new Date(end) : new Date();
  const diff = endTime - startTime;
  if (diff < 0) return 'Just now';

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / 1000 / 60) % 60);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

const getAnalytics = () => axios.get('http://localhost:5000/api/admin/analytics');
const getComplaints = () => axios.get('http://localhost:5000/api/complaints');

const StatCard = ({ title, value, icon, colorClass }) => (
  <div className="glass-card p-6 flex items-center justify-between">
    <div>
      <p className="text-gray-400 text-sm font-mono font-medium mb-1 uppercase tracking-wider">{title}</p>
      <h3 className="text-4xl font-heading font-bold text-white tracking-tight">{value}</h3>
    </div>
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClass}`}>
      {icon}
    </div>
  </div>
);

const AdminDashboard = () => {
  const [stats, setStats] = useState({ total: 0, pending: 0, resolved: 0, workers: [] });
  const [complaints, setComplaints] = useState([]);
  const [previewImage, setPreviewImage] = useState(null);

  // Filter State
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterPriority, setFilterPriority] = useState('All');

  const fetchData = async () => {
    try {
      const statsRes = await getAnalytics();
      setStats(statsRes.data);

      const compRes = await getComplaints();
      setComplaints(compRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      try {
        const statsRes = await getAnalytics();
        if (isMounted) {
          setStats(statsRes.data);
        }

        const compRes = await getComplaints();
        if (isMounted) {
          setComplaints(compRes.data);
        }
      } catch (err) {
        console.error(err);
      }
    };

    loadData();
    const interval = setInterval(loadData, 5000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleAssign = async (complaintId, workerId) => {
    try {
      await axios.put(`http://localhost:5000/api/complaints/${complaintId}`, {
        assigned_to: parseInt(workerId)
      });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this complaint? This action cannot be undone.")) return;
    try {
      await axios.delete(`http://localhost:5000/api/complaints/${id}`);
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Failed to delete complaint.");
    }
  };

  const filteredComplaints = complaints.filter(c => {
    if (filterCategory !== 'All' && c.category !== filterCategory) return false;
    if (filterPriority !== 'All' && c.priority !== filterPriority) return false;
    return true;
  });

  return (
    <div className="max-w-[95%] 2xl:max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-grow flex flex-col gap-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Admin <span className="bg-gradient-to-r from-primary-500 to-accent-gold bg-clip-text text-transparent">Overview</span></h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Grievances" value={stats.total} icon={<FileText className="text-primary-400" />} colorClass="bg-primary-500/10 border border-primary-500/30 shadow-[0_0_20px_rgba(247,147,26,0.15)]" />
        <StatCard title="Pending Resolution" value={stats.pending} icon={<Activity className="text-warning" />} colorClass="bg-warning/10 border border-warning/30 shadow-[0_0_20px_rgba(234,88,12,0.15)]" />
        <StatCard title="Resolved Issues" value={stats.resolved} icon={<CheckCircle className="text-accent-gold" />} colorClass="bg-accent-gold/10 border border-accent-gold/30 shadow-[0_0_20px_rgba(255,214,0,0.15)]" />
        <StatCard title="Active Workers" value={stats.workers.length} icon={<Users className="text-white" />} colorClass="bg-white/5 border border-white/20 shadow-[0_0_20px_rgba(255,255,255,0.05)]" />
      </div>

      <div className="flex flex-col xl:flex-row gap-6">
        <div className="w-full xl:w-2/3 flex flex-col gap-4">
          <div className="glass-card overflow-hidden border border-white/10 p-0">
            <div className="px-6 py-4 border-b border-white/10 bg-black/40 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h2 className="text-lg font-heading font-bold text-white">System Ledger</h2>
              <div className="flex gap-2 w-full sm:w-auto">
                <select
                  className="input-field py-1.5 text-sm flex-1 sm:w-32"
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option value="All">All Categories</option>
                  <option value="Road">Road</option>
                  <option value="Sanitation">Sanitation</option>
                  <option value="Water supply">Water supply</option>
                  <option value="Electricity">Electricity</option>
                  <option value="Other">Other</option>
                </select>
                <select
                  className="input-field py-1.5 text-sm flex-1 sm:w-32"
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(e.target.value)}
                >
                  <option value="All">All Priorities</option>
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>
              </div>
            </div>
          <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-400">
            <thead className="bg-dark-900/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider w-24">Photo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider min-w-[250px]">Details</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider min-w-[140px]">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider min-w-[140px]">Priority</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider min-w-[120px]">Location</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider min-w-[180px]">Assigned To</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider w-20">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-700">
              {filteredComplaints.map(c => (
                <tr key={c.id} className="hover:bg-dark-700/20 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-2">
                      {c.image_url ? (
                        <button
                          onClick={() => setPreviewImage(c.image_url)}
                          className="block w-16 h-16 rounded overflow-hidden border border-dark-700 hover:opacity-80 transition-opacity focus:outline-none"
                          title="Original Image"
                        >
                          <img src={`http://localhost:5000${c.image_url}`} alt="issue" className="w-full h-full object-cover" />
                        </button>
                      ) : (
                        <div className="w-16 h-16 rounded bg-dark-900 border border-dark-700 flex items-center justify-center text-xs text-gray-500">
                          No img
                        </div>
                      )}
                      {c.status === 'Resolved' && c.resolved_image_url && (
                        <button
                          onClick={() => setPreviewImage(c.resolved_image_url)}
                          className="block w-16 h-16 rounded overflow-hidden border border-accent-gold/30 shadow-[0_0_10px_rgba(255,214,0,0.2)] hover:opacity-80 transition-opacity focus:outline-none relative"
                          title="Resolved Proof"
                        >
                          <div className="absolute bottom-0 inset-x-0 bg-black/80 text-[8px] py-0.5 text-accent-gold text-center font-bold">PROOF</div>
                          <img src={`http://localhost:5000${c.resolved_image_url}`} alt="resolved proof" className="w-full h-full object-cover" />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-gray-200">{c.title}</div>
                    <div className="text-xs text-primary-400 font-mono mt-0.5 mb-1">#ISS-{c.id.toString().padStart(6, '0')}</div>
                    <div className="text-xs text-gray-500 mt-1">
                      Submitted: {new Date(c.created_at).toLocaleString()}
                    </div>
                    {c.status === 'Resolved' && (
                      <>
                        <div className="text-xs text-gray-500 mt-1">
                          Duration: {formatDuration(c.created_at, c.resolved_at)}
                        </div>
                        {c.rating > 0 && (
                          <div className="flex items-center gap-1 mt-1 text-xs text-gray-400">
                            Rating:
                            <div className="flex">
                              {[1, 2, 3, 4, 5].map(star => (
                                <Star key={star} className={`w-3 h-3 ${star <= c.rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-600'}`} />
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-mono font-medium border ${
                      c.status === 'Resolved' ? 'bg-accent-gold/10 text-accent-gold border-accent-gold/30 shadow-[0_0_15px_rgba(255,214,0,0.2)]' :
                      c.status === 'In Progress' ? 'bg-warning/10 text-warning border-warning/30 shadow-[0_0_15px_rgba(247,147,26,0.2)] animate-pulse' :
                      'bg-gray-500/10 text-gray-400 border-gray-500/30 shadow-[0_0_10px_rgba(156,163,175,0.1)]'
                    }`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`flex w-fit items-center gap-1 font-mono font-semibold px-2 py-0.5 rounded-md bg-black/30 border border-white/5 text-xs ${
                      c.priority === 'High' ? 'text-danger shadow-[0_0_10px_rgba(239,68,68,0.3)]' :
                      c.priority === 'Medium' ? 'text-warning' : 'text-gray-400'
                    }`}>
                      {c.priority === 'High' && <AlertTriangle className="w-3 h-3" />}
                      {c.priority} Priority
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {c.location_lat ? (
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${c.location_lat},${c.location_lng}`} target="_blank" rel="noopener noreferrer" className="text-primary-400 hover:text-primary-300 flex items-center gap-1 text-xs hover:underline whitespace-nowrap">
                        <MapPin className="w-3 h-3" /> View Map
                      </a>
                    ) : (
                      <span className="text-gray-600 text-xs">N/A</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <select
                      className="input-field text-sm py-1"
                      value={c.assigned_to ? c.assigned_to.toString() : ''}
                      onChange={(e) => handleAssign(c.id, e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {stats.workers.map(w => (
                        <option key={w.id} value={w.id.toString()}>{w.name}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    {c.status === 'Resolved' && (
                      <button onClick={() => handleDelete(c.id)} className="text-red-500 hover:text-red-400 transition-colors p-2 rounded-lg hover:bg-red-500/10" title="Delete Complaint">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filteredComplaints.length === 0 && (
                <tr>
                  <td colSpan="8" className="px-6 py-8 text-center text-gray-500">
                    No grievances match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        </div>
        </div>

        {/* Right Column: Map */}
        <div className="w-full xl:w-1/3 min-h-[500px] rounded-2xl overflow-hidden border border-white/10 shadow-[0_0_30px_rgba(0,0,0,0.5)] relative z-0 flex flex-col">
          <div className="absolute inset-0">
            <MapContainer center={[28.6139, 77.2090]} zoom={11} className="w-full h-full" style={{ background: '#030304' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.google.com/maps">Google Maps</a>'
              url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
            />
            {complaints.map(c => c.location_lat && c.location_lng && (
              <Marker key={c.id} position={[c.location_lat, c.location_lng]}>
                <Popup className="custom-popup">
                  <div className="font-bold">{c.title}</div>
                  <div className="text-sm">{c.status}</div>
                  <div className="text-xs mt-1 text-gray-500">Pri: {c.priority}</div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
          </div>
        </div>
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 bg-dark-900/90 backdrop-blur-sm flex items-center justify-center p-4 z-[100]" onClick={() => setPreviewImage(null)}>
          <div className="relative max-w-4xl w-full flex justify-center">
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute -top-10 right-0 md:-right-4 text-white hover:text-gray-300 text-2xl font-bold focus:outline-none"
            >
              ✕
            </button>
            <img src={`http://localhost:5000${previewImage}`} alt="Preview" className="max-w-full max-h-[85vh] rounded-lg shadow-2xl border border-dark-700" onClick={e => e.stopPropagation()} />
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
