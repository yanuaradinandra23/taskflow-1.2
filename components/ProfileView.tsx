
import React, { useState, useRef } from 'react';
import { User, Mail, Shield, LogOut, Camera, MapPin, Briefcase, Loader2, Check, Send, Smartphone, Eye, EyeOff, Globe, Laptop, Smartphone as PhoneIcon } from 'lucide-react';
import { UserProfile, ToastNotification } from '../types';
import * as dataService from '../services/dataService';

interface ProfileViewProps {
  user: UserProfile;
  onUpdateUser: (updates: Partial<UserProfile>) => void;
  onLogout: () => void;
  showToast: (msg: string, type: ToastNotification['type']) => void;
}

const ProfileView: React.FC<ProfileViewProps> = ({ user, onUpdateUser, onLogout, showToast }) => {
  const [formData, setFormData] = useState({
    name: user.name,
    email: user.email,
    bio: user.bio,
    role: user.role,
    telegramChatId: user.telegramChatId || ''
  });
  
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isResettingPass, setIsResettingPass] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isTestingNotif, setIsTestingNotif] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  // Security States
  const [emailVisible, setEmailVisible] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
        await dataService.updateProfile(formData);
        onUpdateUser(formData);
        setIsEditing(false);
        showToast("Profile updated successfully", "success");
    } catch (e) {
        showToast("Failed to update profile", "error");
    } finally {
        setIsSaving(false);
    }
  };

  const handlePasswordReset = () => {
    setIsResettingPass(true);
    setTimeout(() => {
        setIsResettingPass(false);
        showToast("Password reset link sent to email", "info");
    }, 1500);
  };

  const handleLogoutClick = () => {
    setIsLoggingOut(true);
    setTimeout(() => {
        onLogout();
    }, 500);
  };

  const handleTestNotification = async () => {
    if (!formData.telegramChatId) {
        showToast("Please save a Telegram Chat ID first", "error");
        return;
    }
    setIsTestingNotif(true);
    try {
        await dataService.sendTelegramNotification(
            formData.telegramChatId, 
            "🔔 Test Notification from TaskFlow! Your integration is working."
        );
        showToast("Test message sent to Telegram!", "success");
    } catch (error) {
        showToast("Failed to send. Check ID or Backend connection.", "error");
    } finally {
        setIsTestingNotif(false);
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        if (file.size > 5 * 1024 * 1024) {
            showToast("Image too large. Max 5MB.", "error");
            return;
        }
        setIsUploading(true);
        const reader = new FileReader();
        reader.onloadend = async () => {
            const base64String = reader.result as string;
            try {
                await dataService.uploadAvatar(base64String);
                onUpdateUser({ avatar: base64String });
                showToast("Photo uploaded successfully", "success");
            } catch (err) {
                showToast("Failed to upload photo", "error");
            } finally {
                setIsUploading(false);
            }
        };
        reader.readAsDataURL(file);
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  // Mock Data for "Recent Devices" Feature
  const recentDevices = [
      { id: 1, name: 'Chrome on Windows', type: 'desktop', ip: '192.168.1.101', active: true, lastActive: 'Now' },
      { id: 2, name: 'iPhone 13 Pro', type: 'mobile', ip: '10.5.22.11', active: false, lastActive: '2 hours ago' },
      { id: 3, name: 'MacBook Air', type: 'laptop', ip: '172.16.0.5', active: false, lastActive: 'Yesterday' }
  ];

  return (
    <div className="animate-fade-in max-w-4xl mx-auto pb-10">
      {/* Header / Cover */}
      <div className="h-48 rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 relative mb-16">
        <div className="absolute -bottom-12 left-8 flex items-end">
          <div className="relative group cursor-pointer" onClick={handleAvatarClick}>
             <div className="w-32 h-32 rounded-full border-4 border-white dark:border-[#191919] bg-slate-200 dark:bg-slate-700 flex items-center justify-center overflow-hidden shadow-lg relative">
                {isUploading ? (
                    <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
                ) : user.avatar ? (
                    <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                    <span className="text-4xl font-bold text-slate-400 select-none">{getInitials(user.name)}</span>
                )}
                
                {/* Overlay for hover effect */}
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-full">
                    <Camera className="w-8 h-8 text-white" />
                </div>
             </div>
             <button className="absolute bottom-2 right-2 p-2 bg-slate-900 text-white rounded-full shadow-md z-10 hover:bg-slate-800 transition-colors">
                <Camera className="w-4 h-4" />
             </button>
             <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
          </div>
        </div>
      </div>

      <div className="px-4 md:px-8">
        <div className="flex justify-between items-start mb-8">
           <div className="pt-2">
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{user.name}</h1>
              <p className="text-slate-500 dark:text-slate-400">{user.role} • Joined Jan 2024</p>
           </div>
           <div className="flex gap-3">
              {isEditing ? (
                 <>
                   <button onClick={() => setIsEditing(false)} disabled={isSaving} className="px-4 py-2 text-slate-500 font-medium hover:bg-slate-100 dark:hover:bg-[#252525] rounded-lg disabled:opacity-50">Cancel</button>
                   <button onClick={handleSave} disabled={isSaving} className="px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 flex items-center gap-2 disabled:opacity-70">
                     {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                     Save Changes
                   </button>
                 </>
              ) : (
                 <button onClick={() => setIsEditing(true)} className="px-4 py-2 border border-slate-200 dark:border-[#333] text-slate-700 dark:text-slate-200 font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-[#252525]">Edit Profile</button>
              )}
           </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
           {/* Left Column: Stats & Info */}
           <div className="space-y-6">
              <div className="bg-white dark:bg-[#202020] p-6 rounded-xl border border-slate-200 dark:border-[#2f2f2f] shadow-sm">
                 <h3 className="font-bold text-slate-800 dark:text-white mb-4">About</h3>
                 
                 <div className="space-y-4">
                    <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                       <Briefcase className="w-4 h-4 text-slate-400" />
                       <span>{user.role}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                       <MapPin className="w-4 h-4 text-slate-400" />
                       <span>Jakarta, Indonesia</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                       <Mail className="w-4 h-4 text-slate-400" />
                       <span className="truncate">{user.email || 'No email set'}</span>
                    </div>
                 </div>

                 <div className="mt-6 pt-6 border-t border-slate-100 dark:border-[#2f2f2f]">
                    <h4 className="text-xs font-bold uppercase text-slate-400 mb-3">Subscription</h4>
                    <div className="flex items-center justify-between p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg">
                       <span className="text-sm font-bold text-indigo-700 dark:text-indigo-300">Pro Plan</span>
                       <span className="text-xs font-medium text-indigo-600 bg-white dark:bg-black/20 px-2 py-1 rounded">Active</span>
                    </div>
                 </div>
              </div>
           </div>

           {/* Right Column: Edit Form or Details */}
           <div className="md:col-span-2 space-y-6">
              
              {/* Profile Details Form */}
              <div className="bg-white dark:bg-[#202020] p-6 rounded-xl border border-slate-200 dark:border-[#2f2f2f] shadow-sm">
                 <h3 className="font-bold text-slate-800 dark:text-white mb-6">Profile Details</h3>
                 
                 <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div>
                          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Username / Name</label>
                          <input 
                             name="name"
                             type="text" 
                             value={formData.name} 
                             onChange={handleInputChange}
                             disabled={!isEditing}
                             className="w-full p-2.5 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-70 disabled:cursor-not-allowed"
                          />
                       </div>
                       <div>
                          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Role</label>
                          <input 
                             name="role"
                             type="text"
                             value={formData.role}
                             onChange={handleInputChange}
                             disabled={!isEditing}
                             className="w-full p-2.5 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-70 disabled:cursor-not-allowed"
                          />
                       </div>
                    </div>

                    <div>
                       <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Bio</label>
                       <textarea 
                          name="bio"
                          value={formData.bio}
                          onChange={handleInputChange}
                          disabled={!isEditing}
                          rows={3}
                          className="w-full p-2.5 bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-70 disabled:cursor-not-allowed resize-none"
                       />
                    </div>
                 </div>
              </div>

              {/* NEW: Email Security Section */}
              <div className="bg-white dark:bg-[#202020] p-6 rounded-xl border border-slate-200 dark:border-[#2f2f2f] shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                         <Shield className="w-5 h-5 text-indigo-500" /> Email & Security
                      </h3>
                      <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full border border-green-200 font-bold flex items-center gap-1">
                          <Check className="w-3 h-3" /> Verified
                      </span>
                  </div>
                  
                  <div className="p-4 bg-slate-50 dark:bg-[#252525] rounded-xl border border-slate-200 dark:border-[#333] space-y-4">
                      <div className="flex items-center justify-between">
                          <div>
                              <p className="text-xs font-bold text-slate-500 uppercase mb-1">Primary Email</p>
                              <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium text-slate-800 dark:text-white">
                                      {emailVisible ? formData.email : formData.email.replace(/(.{2})(.*)(@.*)/, "$1***$3")}
                                  </span>
                                  <button onClick={() => setEmailVisible(!emailVisible)} className="text-slate-400 hover:text-indigo-500 transition-colors">
                                      {emailVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                  </button>
                              </div>
                          </div>
                          {isEditing && (
                              <button className="text-xs text-indigo-600 font-bold hover:underline">Change</button>
                          )}
                      </div>
                      
                      {isEditing && (
                          <div className="pt-3 border-t border-slate-200 dark:border-[#444]">
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Update Email Address</label>
                              <input 
                                 name="email"
                                 type="email" 
                                 value={formData.email} 
                                 onChange={handleInputChange}
                                 className="w-full p-2 text-sm bg-white dark:bg-[#333] border border-slate-200 dark:border-[#444] rounded focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                              />
                              <p className="text-[10px] text-slate-400 mt-1">Changing email will require re-verification.</p>
                          </div>
                      )}
                  </div>

                  <div className="mt-4 flex items-center justify-between p-4 border border-slate-200 dark:border-[#333] rounded-lg">
                        <div className="flex items-center gap-3">
                           <Shield className="w-5 h-5 text-slate-400" />
                           <div>
                              <p className="font-medium text-slate-700 dark:text-slate-200">Password</p>
                              <p className="text-xs text-slate-500">Last changed 3 months ago</p>
                           </div>
                        </div>
                        <button 
                           onClick={handlePasswordReset}
                           disabled={isResettingPass}
                           className="text-xs font-bold bg-white dark:bg-[#333] border border-slate-200 dark:border-[#444] px-3 py-1.5 rounded hover:bg-slate-50 dark:hover:bg-[#444] transition-colors disabled:opacity-50"
                        >
                           {isResettingPass ? 'Sending...' : 'Reset Password'}
                        </button>
                  </div>
              </div>

              {/* NEW USEFUL FEATURE: Recent Devices / Active Sessions */}
              <div className="bg-white dark:bg-[#202020] p-6 rounded-xl border border-slate-200 dark:border-[#2f2f2f] shadow-sm">
                  <h3 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                     <Laptop className="w-5 h-5 text-blue-500" /> Recent Devices
                  </h3>
                  <div className="space-y-1">
                      {recentDevices.map(device => (
                          <div key={device.id} className="flex items-center justify-between p-3 hover:bg-slate-50 dark:hover:bg-[#252525] rounded-lg transition-colors">
                              <div className="flex items-center gap-3">
                                  <div className={`p-2 rounded-full ${device.active ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-500 dark:bg-[#333]'}`}>
                                      {device.type === 'mobile' ? <PhoneIcon className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                                  </div>
                                  <div>
                                      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{device.name}</p>
                                      <p className="text-xs text-slate-500">{device.ip} • {device.lastActive}</p>
                                  </div>
                              </div>
                              {device.active ? (
                                  <span className="text-[10px] font-bold text-green-600 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded">Active Now</span>
                              ) : (
                                  <button className="text-xs text-red-500 hover:underline">Revoke</button>
                              )}
                          </div>
                      ))}
                  </div>
              </div>

              {/* Notifications */}
              <div className="bg-white dark:bg-[#202020] p-6 rounded-xl border border-slate-200 dark:border-[#2f2f2f] shadow-sm">
                  <h3 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                     <Smartphone className="w-5 h-5 text-purple-500" /> Notifications
                  </h3>
                  <div className="p-4 bg-purple-50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-900/30 rounded-lg">
                    <div className="flex items-start gap-3">
                        <Send className="w-5 h-5 text-purple-600 mt-1" />
                        <div className="flex-1">
                            <h4 className="font-bold text-slate-800 dark:text-white text-sm">Telegram Bot</h4>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 mb-2">
                                Receive instant alerts for tasks and mentions.
                            </p>
                            <div className="flex gap-2">
                                <input 
                                name="telegramChatId"
                                type="text" 
                                placeholder="Chat ID (e.g. 123456789)"
                                value={formData.telegramChatId}
                                onChange={handleInputChange}
                                disabled={!isEditing}
                                className="flex-1 p-2 text-xs bg-white dark:bg-[#333] border border-slate-200 dark:border-[#444] rounded focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                                />
                                <button 
                                onClick={handleTestNotification}
                                disabled={isTestingNotif || !formData.telegramChatId}
                                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded flex items-center gap-1 disabled:opacity-50"
                                >
                                {isTestingNotif ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Test'}
                                </button>
                            </div>
                        </div>
                    </div>
                  </div>
              </div>

              {/* Logout Button */}
              <button 
                onClick={handleLogoutClick}
                disabled={isLoggingOut}
                className="w-full flex items-center justify-center gap-2 p-4 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 font-bold rounded-xl hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors disabled:opacity-70 border border-red-100 dark:border-red-900/30"
              >
                {isLoggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                {isLoggingOut ? 'Signing out safely...' : 'Sign Out of All Devices'}
              </button>

           </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileView;
