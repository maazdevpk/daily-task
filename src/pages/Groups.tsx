import { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, where, onSnapshot, or, addDoc, updateDoc, arrayUnion, arrayRemove, doc, getDocs, limit, deleteDoc, deleteField } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Plus, Share2, UserPlus, ShieldCheck, MessageSquare, ListTodo, X, Send, Trash2, Phone, Edit2 } from 'lucide-react';
import { cn } from '../lib/utils';
import VoiceTaskInput from '../components/VoiceTaskInput';
import { Group, UserProfile } from '../types';

export default function Groups() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [showAddGroup, setShowAddGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editGroupNameStr, setEditGroupNameStr] = useState('');
  
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(null);
  
  const [editingMemberId, setEditingMemberId] = useState<{groupId: string, memberId: string} | null>(null);
  const [editMemberNameStr, setEditMemberNameStr] = useState('');
  
  const [confirmRemoveMemberId, setConfirmRemoveMemberId] = useState<{groupId: string, memberId: string} | null>(null);

  const [activeGroupForTask, setActiveGroupForTask] = useState<string | null>(null);
  const [inviteNameOrEmail, setInviteNameOrEmail] = useState('');
  const [inviteWhatsApp, setInviteWhatsApp] = useState('');
  const [activeGroupForInvite, setActiveGroupForInvite] = useState<string | null>(null);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [memberProfiles, setMemberProfiles] = useState<{ [uid: string]: UserProfile }>({});

  useEffect(() => {
    if (!auth.currentUser) return;
    
    const tasksQ = query(
      collection(db, 'tasks'),
      where('viewers', 'array-contains', auth.currentUser.uid)
    );

    const unsubscribe = onSnapshot(tasksQ, (snapshot) => {
      const activeGroups = groups.map(g => g.id);
      const activity = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter((t: any) => t.groupId && activeGroups.includes(t.groupId) && t.status === 'completed')
        .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      setRecentActivity(activity.slice(0, 5));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    });

    return () => unsubscribe();
  }, [groups]);

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(
      collection(db, 'groups'),
      or(
        where('members', 'array-contains', auth.currentUser.uid),
        where('createdBy', '==', auth.currentUser.uid)
      )
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedGroups = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Group));
      setGroups(fetchedGroups);

      // Fetch member profiles
      const allMemberIds = Array.from(new Set(fetchedGroups.flatMap(g => g.members)));
      allMemberIds.forEach(async (uid) => {
        if (!memberProfiles[uid]) {
          const userSnap = await getDocs(query(collection(db, 'users'), where('uid', '==', uid)));
          if (!userSnap.empty) {
            setMemberProfiles(prev => ({
              ...prev,
              [uid]: userSnap.docs[0].data() as UserProfile
            }));
          }
        }
      });
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'groups');
    });
    return () => unsubscribe();
  }, []);

  const handleCreateGroup = async () => {
    if (!auth.currentUser || !newGroupName.trim()) return;
    try {
      await addDoc(collection(db, 'groups'), {
        name: newGroupName.trim(),
        members: [],
        createdBy: auth.currentUser.uid,
        createdAt: new Date().toISOString(),
        memberNames: {},
        whatsappNumbers: {}
      });
      setNewGroupName('');
      setShowAddGroup(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'groups');
    }
  };

  const handleEditGroup = async () => {
    if (editingGroupId && editGroupNameStr.trim()) {
      try {
        await updateDoc(doc(db, 'groups', editingGroupId), {
          name: editGroupNameStr.trim()
        });
        setEditingGroupId(null);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, 'groups');
      }
    }
  };

  const handleEditMemberName = async () => {
    if (editingMemberId) {
      try {
        const str = editMemberNameStr.trim();
        const updateVal = str ? str : deleteField();
        await updateDoc(doc(db, 'groups', editingMemberId.groupId), {
          [`memberNames.${editingMemberId.memberId}`]: updateVal
        });
        setEditingMemberId(null);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, 'groups');
      }
    }
  };

  const executeRemoveMember = async () => {
    if (!confirmRemoveMemberId) return;
    try {
      const groupRef = doc(db, 'groups', confirmRemoveMemberId.groupId);
      await updateDoc(groupRef, {
        members: arrayRemove(confirmRemoveMemberId.memberId)
      });
      setConfirmRemoveMemberId(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'groups');
    }
  };

  const executeDeleteGroup = async () => {
    if (!confirmDeleteGroupId) return;
    try {
      await deleteDoc(doc(db, 'groups', confirmDeleteGroupId));
      setConfirmDeleteGroupId(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'groups');
    }
  };

  const addMember = async (groupId: string) => {
    if (!inviteNameOrEmail.trim()) return;
    try {
      let userToAdd = '';
      let userName = inviteNameOrEmail.trim();

      if (inviteNameOrEmail.includes('@')) {
        const userQ = query(collection(db, 'users'), where('email', '==', inviteNameOrEmail.trim()));
        const userSnap = await getDocs(userQ);
        if (!userSnap.empty) {
          userToAdd = userSnap.docs[0].id;
          userName = userSnap.docs[0].data().displayName || userName;
        }
      }

      if (!userToAdd) {
        userToAdd = `virtual_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
      }

      const groupRef = doc(db, 'groups', groupId);
      
      const updates: any = {
        members: arrayUnion(userToAdd),
        [`memberNames.${userToAdd}`]: userName,
      };

      if (inviteWhatsApp.trim()) {
        updates[`whatsappNumbers.${userToAdd}`] = inviteWhatsApp.trim();
      }

      await updateDoc(groupRef, updates);
      
      setInviteNameOrEmail('');
      setInviteWhatsApp('');
      setActiveGroupForInvite(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'groups');
    }
  };



  const shareGroupWhatsApp = (group: any) => {
    const text = `*Roz Ka Kaam: Group Invitation*%0A%0AJoin our family group *${group.name}* on the app to share tasks and stay organized!%0A%0A_Aapka Roz Ka Kaam App_`;
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const openWhatsApp = (number: string) => {
    const cleanNumber = number.replace(/\D/g, '');
    window.open(`https://wa.me/${cleanNumber}`, '_blank');
  };

  return (
    <div className="p-6 space-y-8 pb-32">
      <header className="space-y-1">
        <div className="flex items-center space-x-2 text-emerald-700">
          <Users size={20} />
          <span className="font-bold text-xs uppercase tracking-widest">Family Groups</span>
        </div>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Family Groups</h1>
      </header>

      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">Your Groups</h2>
          <button onClick={() => setShowAddGroup(!showAddGroup)} className="p-2 bg-emerald-700 text-white rounded-full transition-transform active:scale-95">
            <Plus size={20} />
          </button>
        </div>

        {showAddGroup && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-emerald-50 p-4 rounded-3xl border border-emerald-100 space-y-3"
          >
            <input
              type="text"
              placeholder="Group name (e.g. Smith Family)"
              className="w-full bg-white border-none rounded-2xl p-4 focus:ring-2 focus:ring-emerald-500/20 font-medium"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
            />
            <button
              onClick={handleCreateGroup}
              className="w-full bg-emerald-700 text-white font-bold py-3 rounded-2xl shadow-lg shadow-emerald-700/20"
            >
              Create Group
            </button>
          </motion.div>
        )}

        <div className="grid grid-cols-1 gap-6">
          {groups.length > 0 ? (
            groups.map((group) => (
              <div key={group.id} className="bg-white border border-gray-100 p-6 rounded-3xl shadow-sm space-y-6 overflow-hidden">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    {editingGroupId === group.id ? (
                      <div className="flex items-center space-x-2">
                        <input 
                          type="text" 
                          value={editGroupNameStr} 
                          onChange={(e) => setEditGroupNameStr(e.target.value)}
                          className="bg-gray-100 px-3 py-1 rounded-lg text-lg font-bold w-40"
                          autoFocus
                        />
                        <button onClick={handleEditGroup} className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">Save</button>
                        <button onClick={() => setEditingGroupId(null)} className="p-2 bg-gray-100 text-gray-500 rounded-lg"><X size={16}/></button>
                      </div>
                    ) : (
                      <h3 className="text-xl font-black text-gray-900">{group.name}</h3>
                    )}
                    <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">{group.members.length} Members</p>
                  </div>
                  <div className="flex space-x-2">
                    {group.createdBy === auth.currentUser?.uid && (
                      <>
                        <button 
                          onClick={() => {
                            setEditingGroupId(group.id);
                            setEditGroupNameStr(group.name);
                          }}
                          className="p-2 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-colors"
                          title="Edit Group Name"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => setConfirmDeleteGroupId(group.id)}
                          className="p-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors"
                          title="Delete Group"
                        >
                          <Trash2 size={18} />
                        </button>
                      </>
                    )}
                    <div className="bg-emerald-50 p-2 rounded-xl text-emerald-700">
                      <ShieldCheck size={20} />
                    </div>
                  </div>
                </div>

                {confirmDeleteGroupId === group.id && (
                  <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl space-y-3">
                    <p className="text-sm font-bold">Are you sure you want to delete this group entirely?</p>
                    <div className="flex space-x-2">
                      <button onClick={executeDeleteGroup} className="flex-1 bg-red-600 text-white p-2 rounded-lg font-bold text-sm">Delete</button>
                      <button onClick={() => setConfirmDeleteGroupId(null)} className="flex-1 bg-red-200 text-red-900 p-2 rounded-lg font-bold text-sm">Cancel</button>
                    </div>
                  </div>
                )}

                {/* Members List */}
                <div className="space-y-3 bg-gray-50 p-4 rounded-2xl">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 px-1">Group Members</p>
                  <div className="space-y-2">
                    {group.members.map((m: string) => {
                      const profile = memberProfiles[m];
                      const wp = group.whatsappNumbers?.[m];
                      const isEditingThisMember = editingMemberId?.groupId === group.id && editingMemberId?.memberId === m;
                      const isConfirmingRemoveThisMember = confirmRemoveMemberId?.groupId === group.id && confirmRemoveMemberId?.memberId === m;

                      return (
                        <div key={m} className="space-y-2">
                          <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-gray-100">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-xs font-bold text-emerald-700 shrink-0">
                                {group.memberNames?.[m] ? group.memberNames[m].substring(0, 2).toUpperCase() : '--'}
                              </div>
                              <div className="flex flex-col flex-1 min-w-0">
                                {isEditingThisMember ? (
                                  <div className="flex items-center space-x-2">
                                    <input 
                                      type="text" 
                                      value={editMemberNameStr}
                                      onChange={(e) => setEditMemberNameStr(e.target.value)}
                                      className="bg-gray-100 px-2 py-1 rounded-md text-sm font-bold w-24"
                                      autoFocus
                                    />
                                    <button onClick={handleEditMemberName} className="p-1 bg-emerald-100 text-emerald-700 rounded-md text-xs font-bold">Save</button>
                                    <button 
                                       onClick={async () => {
                                          try {
                                             await updateDoc(doc(db, 'groups', group.id), {
                                                [`memberNames.${m}`]: deleteField()
                                             });
                                             setEditingMemberId(null);
                                          } catch (e) {
                                             console.error(e);
                                          }
                                       }}
                                       className="p-1 bg-red-100 text-red-700 rounded-md text-xs font-bold"
                                    >
                                      Delete
                                    </button>
                                    <button onClick={() => setEditingMemberId(null)} className="p-1 text-gray-500 rounded-md"><X size={12}/></button>
                                  </div>
                                ) : (
                                  <span className="text-sm font-bold text-gray-900 truncate">{group.memberNames?.[m] || 'No Name'}</span>
                                )}
                                {wp && !isEditingThisMember && (
                                  <span className="text-[10px] text-gray-500 flex items-center">
                                    <Phone size={8} className="mr-1" />
                                    {wp}
                                  </span>
                                )}
                              </div>
                            </div>
                            {!isEditingThisMember && (
                              <div className="flex items-center space-x-1">
                                {wp && (
                                  <button 
                                    onClick={() => openWhatsApp(wp)}
                                    className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                                    title="Chat on WhatsApp"
                                  >
                                    <MessageSquare size={14} />
                                  </button>
                                )}
                                {group.createdBy === auth.currentUser?.uid && (
                                  <button 
                                    onClick={() => {
                                      setEditingMemberId({groupId: group.id, memberId: m});
                                      setEditMemberNameStr(group.memberNames?.[m] || '');
                                    }}
                                    className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg"
                                    title="Edit Member Name"
                                  >
                                    <Edit2 size={14} />
                                  </button>
                                )}
                                {(group.createdBy === auth.currentUser?.uid) && (
                                  <button 
                                    onClick={() => setConfirmRemoveMemberId({groupId: group.id, memberId: m})}
                                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                                    title="Remove Member"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                          
                          {isConfirmingRemoveThisMember && (
                            <div className="bg-red-50 border border-red-200 text-red-800 p-3 rounded-xl flex items-center justify-between">
                              <span className="text-xs font-bold">Remove this member?</span>
                              <div className="flex space-x-2">
                                <button onClick={executeRemoveMember} className="bg-red-600 text-white px-3 py-1 rounded-lg font-bold text-xs">Remove</button>
                                <button onClick={() => setConfirmRemoveMemberId(null)} className="bg-red-200 text-red-900 px-3 py-1 rounded-lg font-bold text-xs">Cancel</button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button 
                    onClick={() => setActiveGroupForTask(group.id)}
                    className="flex-1 bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-lg shadow-emerald-700/20 active:scale-95 transition-transform"
                  >
                    <ListTodo size={14} />
                    <span>Assign Task</span>
                  </button>
                  <button 
                    onClick={() => setActiveGroupForInvite(group.id)}
                    className="bg-emerald-50 text-emerald-700 font-bold p-3 rounded-xl text-xs flex items-center justify-center hover:bg-emerald-100 transition-colors"
                    title="Add Member"
                  >
                    <UserPlus size={18} />
                  </button>
                </div>

                <div className="flex gap-2">
                  <button 
                    onClick={() => shareGroupWhatsApp(group)}
                    className="flex-1 bg-gray-50 text-gray-700 font-bold py-2 rounded-xl text-xs flex items-center justify-center space-x-2"
                  >
                    <Share2 size={14} />
                    <span>Invite Link</span>
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12 px-6 bg-gray-50 rounded-3xl space-y-4">
              <Users className="mx-auto text-gray-200" size={48} />
              <p className="text-gray-500 font-medium italic">No family groups yet. Add your family to stay organized!</p>
            </div>
          )}
        </div>
      </section>
      
      {recentActivity.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center space-x-2 px-1">
            <ShieldCheck size={18} className="text-blue-600" />
            <h2 className="text-sm font-black text-gray-400 uppercase tracking-widest">Recent Activity</h2>
          </div>
          <div className="bg-blue-50/50 rounded-[2rem] p-6 border-2 border-blue-100 space-y-4">
            {recentActivity.map(activity => (
              <div key={activity.id} className="flex items-start space-x-3 text-sm">
                 <div className="bg-blue-600 text-white p-1.5 rounded-lg mt-0.5">
                   <Send size={12} />
                 </div>
                 <div className="space-y-0.5">
                   <p className="text-gray-900 font-medium">
                     <span className="font-black text-blue-700">A task</span> was completed: {activity.title}
                   </p>
                   {groups.find(g => g.id === activity.groupId) && (
                     <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                       Group: {groups.find(g => g.id === activity.groupId)?.name}
                     </p>
                   )}
                 </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Task Assignment Modal */}
      <AnimatePresence>
        {activeGroupForTask && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="bg-white rounded-t-[3rem] w-full max-w-lg p-6 pb-12 space-y-6 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <div className="space-y-1">
                  <h3 className="text-xl font-black text-gray-900">Task Assigned to Group</h3>
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-widest italic">This task will be visible to all group members</p>
                </div>
                <button onClick={() => setActiveGroupForTask(null)} className="p-2 bg-gray-100 rounded-full">
                  <X size={20} />
                </button>
              </div>

              <div className="max-h-[60vh] overflow-y-auto pr-2">
                 <VoiceTaskInput onTaskAdded={() => setActiveGroupForTask(null)} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Invite Modal */}
      <AnimatePresence>
        {activeGroupForInvite && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[2.5rem] w-full max-w-sm p-8 space-y-6 shadow-2xl"
            >
              <div className="space-y-2 text-center">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-2">
                  <UserPlus size={32} />
                </div>
                <h3 className="text-2xl font-black text-gray-900">Add Family Member</h3>
                <p className="text-sm text-gray-500 font-medium">Enter their details below.</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Name or Email (Required)</label>
                  <input
                    type="text"
                    placeholder="E.g. Ahmed or ahmed@gmail.com"
                    className="w-full bg-gray-50 border-none rounded-2xl p-4 focus:ring-2 focus:ring-emerald-500/20 font-medium"
                    value={inviteNameOrEmail}
                    onChange={(e) => setInviteNameOrEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">WhatsApp Number (Optional)</label>
                  <div className="relative">
                    <input
                      type="tel"
                      placeholder="923001234567"
                      className="w-full bg-gray-50 border-none rounded-2xl p-4 pl-12 focus:ring-2 focus:ring-emerald-500/20 font-medium"
                      value={inviteWhatsApp}
                      onChange={(e) => setInviteWhatsApp(e.target.value)}
                    />
                    <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-600" />
                  </div>
                  <p className="text-[8px] text-gray-400 font-medium px-1 uppercase tracking-wider">Include country code (e.g. 92 for Pakistan)</p>
                </div>
                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setActiveGroupForInvite(null)}
                    className="flex-1 bg-gray-100 text-gray-700 font-bold py-4 rounded-2xl"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => addMember(activeGroupForInvite)}
                    className="flex-1 bg-emerald-700 text-white font-bold py-4 rounded-2xl flex items-center justify-center space-x-2 shadow-lg shadow-emerald-700/20"
                  >
                    <Send size={18} />
                    <span>Invite</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
