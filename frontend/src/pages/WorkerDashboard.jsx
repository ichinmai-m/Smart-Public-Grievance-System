import { useState, useEffect } from 'react';
import axios from 'axios';
import { Camera, CheckCircle, Clock, Star, Trophy } from 'lucide-react';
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

const StatusBadge = ({ status }) => {
  const colors = {
    'Submitted': 'bg-gray-500/10 text-gray-400 border-gray-500/30 shadow-[0_0_10px_rgba(156,163,175,0.1)]',
    'Verified': 'bg-primary-500/10 text-primary-400 border-primary-500/30 shadow-[0_0_10px_rgba(247,147,26,0.1)]',
    'In Progress': 'bg-warning/10 text-warning border-warning/30 shadow-[0_0_15px_rgba(247,147,26,0.2)] animate-pulse',
    'Resolved': 'bg-accent-gold/10 text-accent-gold border-accent-gold/30 shadow-[0_0_15px_rgba(255,214,0,0.2)]',
  };
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-mono font-medium border ${colors[status] || colors['Submitted']}`}>
      {status}
    </span>
  );
};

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

const getAssignedComplaints = () => axios.get('http://localhost:5000/api/complaints');

const WorkerDashboard = () => {
  const [complaints, setComplaints] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  // Update Form State
  const [status, setStatus] = useState('In Progress');
  const [comment, setComment] = useState('');
  const [image, setImage] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  const fetchAssigned = async () => {
    try {
      const res = await getAssignedComplaints();
      setComplaints(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const loadAssigned = async () => {
      try {
        const res = await getAssignedComplaints();
        if (isMounted) {
          setComplaints(res.data);
        }
      } catch (err) {
        console.error(err);
      }
    };

    loadAssigned();
    const interval = setInterval(loadAssigned, 5000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const ratedComplaints = complaints.filter(c => c.rating > 0);
  const avgRating = ratedComplaints.length ? (ratedComplaints.reduce((acc, c) => acc + c.rating, 0) / ratedComplaints.length).toFixed(1) : 0;

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selectedId) return;

    setUpdating(true);
    const formData = new FormData();
    formData.append('status', status);
    formData.append('comment', comment);
    if (image) {
      formData.append('image', image);
    }

    try {
      await axios.put(`http://localhost:5000/api/complaints/${selectedId}`, formData);
      setSelectedId(null);
      setStatus('In Progress');
      setComment('');
      setImage(null);
      fetchAssigned();
    } catch (err) {
      console.error(err);
      alert("Failed to update status.");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="max-w-[95%] 2xl:max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-grow flex flex-col gap-8">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Assigned <span className="bg-gradient-to-r from-primary-500 to-accent-gold bg-clip-text text-transparent">Tasks</span></h1>
        <div className="flex items-center gap-4 bg-black/40 px-4 py-2 rounded-2xl border border-white/10 shadow-[0_0_30px_-10px_rgba(255,214,0,0.15)]">
          <div className="flex items-center gap-3">
            <div className="bg-accent-gold/10 p-2 rounded-xl border border-accent-gold/20">
              <Trophy className="w-5 h-5 text-accent-gold" />
            </div>
            <div>
              <div className="text-sm font-heading font-bold text-white leading-tight uppercase tracking-wider">Performance</div>
              <div className="text-xs text-gray-400 font-mono mt-0.5">
                {ratedComplaints.length > 0 ? (
                  <span className="flex items-center gap-1">
                    <span className="text-accent-gold font-bold">{avgRating} / 5.0</span>
                    ({ratedComplaints.length} reviews)
                  </span>
                ) : (
                  "No ratings yet"
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-8">
        <div className="w-full xl:w-2/3 flex flex-col gap-6">
          {complaints.length === 0 ? (
            <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
              <CheckCircle className="w-16 h-16 text-success/50 mb-4" />
              <h2 className="text-xl font-bold text-white">All Caught Up!</h2>
              <p className="text-gray-400">You have no pending tasks assigned to you right now.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {complaints.map(c => (
                <div key={c.id} className="glass-card p-6 flex flex-col h-full">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="text-xs text-primary-400 font-mono mb-1 tracking-wider">#ISS-{c.id.toString().padStart(6, '0')}</div>
                  <h3 className="font-heading font-bold text-xl text-white leading-tight">{c.title}</h3>
                </div>
                <StatusBadge status={c.status} />
              </div>

              <div className="flex items-center gap-2 mb-3 text-xs text-gray-500">
                <Clock className="w-3 h-3" />
                <span>{new Date(c.created_at).toLocaleString()}</span>
                {c.status === 'Resolved' && (
                  <>
                    <span className="text-gray-600">•</span>
                    <span>Resolved in: <span className="text-gray-300">{formatDuration(c.created_at, c.resolved_at)}</span></span>
                  </>
                )}
              </div>

              <p className="text-gray-400 text-sm mb-4">{c.description}</p>

              <div className="flex gap-4 mb-4 shrink-0">
                {c.image_url && (
                  <button
                    onClick={() => setPreviewImage(c.image_url)}
                    className="block w-full h-32 rounded-lg overflow-hidden border border-dark-700 hover:opacity-90 transition-opacity focus:outline-none relative group"
                  >
                    <div className="absolute top-2 left-2 bg-black/60 px-2 py-1 rounded text-[10px] font-bold text-white uppercase tracking-wider backdrop-blur-sm border border-white/10 z-10">Original</div>
                    <img src={`http://localhost:5000${c.image_url}`} alt="issue" className="w-full h-full object-cover" />
                  </button>
                )}
                {c.status === 'Resolved' && c.resolved_image_url && (
                  <button
                    onClick={() => setPreviewImage(c.resolved_image_url)}
                    className="block w-full h-32 rounded-lg overflow-hidden border border-accent-gold/30 shadow-[0_0_15px_rgba(255,214,0,0.1)] hover:opacity-90 transition-opacity focus:outline-none relative group"
                  >
                    <div className="absolute top-2 left-2 bg-accent-gold/80 px-2 py-1 rounded text-[10px] font-bold text-black uppercase tracking-wider backdrop-blur-sm border border-black/10 z-10">Resolved Proof</div>
                    <img src={`http://localhost:5000${c.resolved_image_url}`} alt="resolved proof" className="w-full h-full object-cover" />
                  </button>
                )}
              </div>

              <div className="mt-auto flex flex-col gap-4">
                <div className="text-xs text-gray-400 bg-black/40 p-4 rounded-xl border border-white/10 shadow-[0_0_15px_rgba(0,0,0,0.5)]">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-heading font-bold text-gray-300 uppercase tracking-wider">Category:</span> {c.category}
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-heading font-bold text-gray-300 uppercase tracking-wider">Priority:</span>
                    <span className={`${c.priority === 'High' ? 'text-danger shadow-[0_0_10px_rgba(239,68,68,0.3)]' : c.priority === 'Medium' ? 'text-warning' : 'text-gray-400'}`}>
                      {c.priority}
                    </span>
                  </div>
                  {c.rating > 0 && (
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-heading font-bold text-gray-300 uppercase tracking-wider">Rating:</span>
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map(star => (
                          <Star key={star} className={`w-3.5 h-3.5 ${star <= c.rating ? 'text-accent-gold fill-accent-gold drop-shadow-[0_0_5px_rgba(255,214,0,0.5)]' : 'text-gray-600'}`} />
                        ))}
                      </div>
                    </div>
                  )}
                  {c.location_lat && (
                    <div className="flex items-center gap-2 pt-1 border-t border-white/5 mt-2">
                      <span className="font-heading font-bold text-gray-300 uppercase tracking-wider">Loc:</span>
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${c.location_lat},${c.location_lng}`} target="_blank" rel="noopener noreferrer" className="text-primary-400 hover:text-accent-gold transition-colors flex items-center gap-1 hover:underline">
                        View on Map
                      </a>
                    </div>
                  )}
                </div>

                {c.status !== 'Resolved' && (
                  <button
                    onClick={() => setSelectedId(c.id)}
                    className="btn-primary w-full shadow-[0_0_20px_rgba(247,147,26,0.3)]"
                  >
                    Update Status
                  </button>
                )}
              </div>
            </div>
              ))}
            </div>
          )}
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

      {/* Update Modal */}
      {selectedId && (
        <div className="fixed inset-0 bg-dark-900/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="glass-card w-full max-w-md p-6 relative">
            <button
              onClick={() => setSelectedId(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
            >
              ✕
            </button>
            <h3 className="text-xl font-bold text-white mb-6">Update Task Status</h3>

            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">New Status</label>
                <select className="input-field" value={status} onChange={e => setStatus(e.target.value)}>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Comment / Work Done</label>
                <textarea
                  required
                  className="input-field h-24 resize-none"
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  placeholder="Describe the resolution..."
                ></textarea>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Photo Proof <span className="text-red-500">*</span></label>
                <div className="relative">
                  <input required type="file" accept="image/*" onChange={e => setImage(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                  <div className="btn-secondary w-full">
                    <Camera className="w-5 h-5" /> {image ? image.name : 'Upload Required Image'}
                  </div>
                </div>
              </div>

              <button type="submit" disabled={updating} className="btn-primary w-full mt-4">
                {updating ? 'Saving...' : 'Save Update'}
              </button>
            </form>
          </div>
        </div>
      )}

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

export default WorkerDashboard;
