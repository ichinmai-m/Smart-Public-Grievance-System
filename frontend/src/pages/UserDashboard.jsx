import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../useAuth';
import { MapPin, Plus, Clock, ThumbsUp, Camera, Trash2, Star } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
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

const PriorityBadge = ({ priority }) => {
  const colors = {
    'Low': 'text-gray-400',
    'Medium': 'text-warning',
    'High': 'text-danger shadow-[0_0_10px_rgba(239,68,68,0.3)]',
  };
  return (
    <span className={`text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-black/30 border border-white/5 ${colors[priority] || colors['Low']}`}>
      {priority} Priority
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

const LocationPicker = ({ location, setLocation }) => {
  useMapEvents({
    click(e) {
      setLocation({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return location ? (
    <Marker position={[location.lat, location.lng]}>
      <Popup>Your Selected Location</Popup>
    </Marker>
  ) : null;
};

const getComplaints = () => axios.get('http://localhost:5000/api/complaints');

const UserDashboard = () => {
  const [complaints, setComplaints] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const { user } = useAuth();

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(null);
  const [location, setLocation] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  // Filter State
  const [activeTab, setActiveTab] = useState('All');

  const fetchComplaints = async () => {
    try {
      const res = await getComplaints();
      setComplaints(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const loadComplaints = async () => {
      try {
        const res = await getComplaints();
        if (isMounted) {
          setComplaints(res.data);
        }
      } catch (err) {
        console.error(err);
      }
    };

    loadComplaints();
    const interval = setInterval(loadComplaints, 5000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => alert("Could not fetch location. Please ensure location services are enabled.")
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!image) {
      alert("Please upload a photo of the incident. It is required.");
      return;
    }
    setSubmitting(true);
    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    if (location) {
      formData.append('location_lat', location.lat);
      formData.append('location_lng', location.lng);
    }
    if (image) {
      formData.append('image', image);
    }

    try {
      await axios.post('http://localhost:5000/api/complaints', formData);
      setShowForm(false);
      setTitle('');
      setDescription('');
      setImage(null);
      setLocation(null);
      fetchComplaints();
    } catch (err) {
      console.error(err);
      alert("Failed to submit complaint.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (id) => {
    try {
      await axios.post(`http://localhost:5000/api/complaints/${id}/vote`);
      fetchComplaints();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this complaint?")) return;
    try {
      await axios.delete(`http://localhost:5000/api/complaints/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchComplaints();
    } catch (err) {
      console.error(err);
      alert("Failed to delete complaint.");
    }
  };

  const handleRate = async (id, rating) => {
    try {
      await axios.post(`http://localhost:5000/api/complaints/${id}/rate`, { rating }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchComplaints();
    } catch (err) {
      console.error(err);
      alert("Failed to submit rating");
    }
  };

  const filteredComplaints = complaints.filter(c => {
    if (activeTab !== 'All' && c.status !== activeTab) return false;
    return true;
  });

  return (
    <div className="max-w-[95%] 2xl:max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-grow flex flex-col md:flex-row gap-8">

      {/* Left Column: List & Form */}
      <div className="w-full md:w-1/2 flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Recent <span className="bg-gradient-to-r from-primary-500 to-accent-gold bg-clip-text text-transparent">Issues</span></h1>
          <button onClick={() => setShowForm(!showForm)} className="btn-primary">
            <Plus className="w-4 h-4" /> Report Issue
          </button>
        </div>

        {showForm && (
          <div className="glass-card p-6 animate-fade-in-down">
            <h3 className="text-lg font-bold text-white mb-4">Submit New Grievance</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="text" placeholder="Title (e.g. Broken Pothole)" required className="input-field" value={title} onChange={e => setTitle(e.target.value)} />
              <textarea placeholder="Description" required className="input-field h-24 resize-none" value={description} onChange={e => setDescription(e.target.value)}></textarea>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-gray-400">Incident Location</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input type="number" step="any" placeholder="Latitude" className="input-field flex-1 py-2 text-sm" value={location ? location.lat : ''} onChange={e => setLocation(prev => ({lat: parseFloat(e.target.value) || 0, lng: prev?.lng || 0}))} />
                  <input type="number" step="any" placeholder="Longitude" className="input-field flex-1 py-2 text-sm" value={location ? location.lng : ''} onChange={e => setLocation(prev => ({lat: prev?.lat || 0, lng: parseFloat(e.target.value) || 0}))} />
                  <button type="button" onClick={handleLocation} className="btn-secondary whitespace-nowrap text-sm py-2">
                    <MapPin className="w-4 h-4" /> Auto GPS
                  </button>
                </div>
                <p className="text-xs text-gray-500">Or click anywhere on the map to set the exact spot.</p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 mt-2">
                <div className="flex-1 relative">
                  <input type="file" required accept="image/*" onChange={e => setImage(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                  <div className={`btn-secondary w-full text-sm ${!image ? 'border-red-500 text-red-500 hover:border-red-400 hover:text-red-400' : ''}`}>
                    <Camera className="w-4 h-4" /> {image ? image.name : 'Upload Photo (Required)'}
                  </div>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full mt-2">
                {submitting ? 'Submitting...' : 'Submit Grievance'}
              </button>
            </form>
          </div>
        )}

        {/* Status Tabs */}
        <div className="flex bg-black/40 p-1.5 rounded-full mb-6 border border-white/10 shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
          {['All', 'Submitted', 'In Progress', 'Resolved'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 text-sm font-body font-semibold rounded-full transition-all duration-300 ${
                activeTab === tab
                  ? 'bg-gradient-to-r from-primary-500 to-primary-400 text-white shadow-[0_0_20px_-5px_rgba(234,88,12,0.5)] scale-105'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar" style={{maxHeight: 'calc(100vh - 200px)'}}>
          {filteredComplaints.map(c => (
            <div key={c.id} className="glass-card p-6">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <div className="text-xs text-primary-400 font-mono mb-1 tracking-wider">#ISS-{c.id.toString().padStart(6, '0')}</div>
                  <h3 className="font-heading font-bold text-xl text-white">{c.title}</h3>
                </div>
                <StatusBadge status={c.status} />
              </div>
              <p className="text-gray-400 text-sm mb-4 line-clamp-2">{c.description}</p>

              <div className="flex items-center gap-2 mb-4 text-xs text-gray-500">
                <Clock className="w-3 h-3" />
                <span>{new Date(c.created_at).toLocaleString()}</span>
                {c.status === 'Resolved' && (
                  <>
                    <span className="text-gray-600">•</span>
                    <span>Resolved in: <span className="text-gray-300">{formatDuration(c.created_at, c.resolved_at)}</span></span>
                  </>
                )}
              </div>

              <div className="flex gap-4 mb-4">
                {c.image_url && (
                  <div className="w-full h-32 rounded-lg overflow-hidden border border-dark-700 relative group">
                    <div className="absolute top-2 left-2 bg-black/60 px-2 py-1 rounded text-[10px] font-bold text-white uppercase tracking-wider backdrop-blur-sm border border-white/10 z-10">Original</div>
                    <img src={`http://localhost:5000${c.image_url}`} alt="issue" className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                  </div>
                )}
                {c.status === 'Resolved' && c.resolved_image_url && (
                  <div className="w-full h-32 rounded-lg overflow-hidden border border-accent-gold/30 shadow-[0_0_15px_rgba(255,214,0,0.1)] relative group">
                    <div className="absolute top-2 left-2 bg-accent-gold/80 px-2 py-1 rounded text-[10px] font-bold text-black uppercase tracking-wider backdrop-blur-sm border border-black/10 z-10">Resolved Proof</div>
                    <img src={`http://localhost:5000${c.resolved_image_url}`} alt="resolved proof" className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between mt-4 pt-4 border-t border-dark-700">
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-gray-500">Category: <span className="text-gray-300">{c.category}</span></span>
                  <PriorityBadge priority={c.priority} />
                  {c.assigned_to_name && (
                    <span className="text-xs text-gray-500 mt-1">Assigned: <span className="text-primary-400 font-medium">{c.assigned_to_name}</span></span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {c.created_by === user.id && (
                    <button onClick={() => handleDelete(c.id)} className="flex items-center gap-1 text-red-500 hover:text-red-400 transition-colors bg-dark-900 px-3 py-1.5 rounded-lg border border-dark-700 hover:border-red-500/30 text-sm font-medium">
                      <Trash2 className="w-4 h-4" /> Delete
                    </button>
                  )}
                  <button onClick={() => handleVote(c.id)} className="flex items-center gap-1 text-gray-400 hover:text-primary-400 transition-colors bg-dark-900 px-3 py-1.5 rounded-lg border border-dark-700 hover:border-primary-500/30">
                    <ThumbsUp className="w-4 h-4" /> <span className="font-medium text-sm">{c.upvotes}</span>
                  </button>
                </div>
              </div>

              {c.status === 'Resolved' && (
                <div className="mt-4 pt-4 border-t border-dark-700">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-400">Worker Rating:</span>
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          onClick={() => c.created_by === user.id && handleRate(c.id, star)}
                          disabled={c.created_by !== user.id}
                          className={`p-1 ${star <= (c.rating || 0) ? 'text-yellow-500' : 'text-gray-600'} ${c.created_by === user.id ? 'hover:scale-110 transition-transform' : 'cursor-default'}`}
                        >
                          <Star className="w-4 h-4" fill={star <= (c.rating || 0) ? "currentColor" : "none"} />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
          {filteredComplaints.length === 0 && <p className="text-gray-500 text-center py-8">No issues match your filters.</p>}
        </div>
      </div>

      {/* Right Column: Map */}
      <div className="w-full md:w-1/2 min-h-[500px] rounded-2xl overflow-hidden border border-white/10 shadow-[0_0_30px_rgba(0,0,0,0.5)] relative z-0 flex flex-col">
        <div className="absolute inset-0">
          {/* We use a simple view center. In a real app we'd calculate bounds based on points */}
          <MapContainer center={[28.6139, 77.2090]} zoom={11} className="w-full h-full" style={{ background: '#030304' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.google.com/maps">Google Maps</a>'
              url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
            />
            <LocationPicker location={location} setLocation={setLocation} />
            {complaints.map(c => c.location_lat && c.location_lng && (
              <Marker key={c.id} position={[c.location_lat, c.location_lng]}>
                <Popup className="custom-popup">
                  <div className="font-bold">{c.title}</div>
                  <div className="text-sm">{c.status}</div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>

    </div>
  );
};

export default UserDashboard;
