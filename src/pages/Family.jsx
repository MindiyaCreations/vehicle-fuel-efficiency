import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Users, UserPlus, Copy, Check, LogOut, Shield, Info } from 'lucide-react';

export default function Family() {
  const { 
    currentUser, 
    familyId, 
    familyMembers, 
    joinFamily, 
    leaveFamily 
  } = useAuth();

  const [inputFamilyId, setInputFamilyId] = useState('');
  const [memberProfiles, setMemberProfiles] = useState([]);
  const [membersLoading, setMembersLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Fetch member profile details (names, emails) for each member UID
  useEffect(() => {
    let isMounted = true;
    async function loadMembers() {
      if (!familyMembers || familyMembers.length === 0) {
        if (isMounted) {
          setMemberProfiles([]);
          setMembersLoading(false);
        }
        return;
      }

      setMembersLoading(true);
      try {
        const profiles = await Promise.all(
          familyMembers.map(async (uid) => {
            try {
              const uDoc = await getDoc(doc(db, 'users', uid));
              if (uDoc.exists()) {
                const data = uDoc.data();
                return {
                  uid,
                  email: data.email || 'No email provided',
                  displayName: data.displayName || ''
                };
              }
            } catch (err) {
              console.error(`Error loading profile for ${uid}:`, err);
            }
            return {
              uid,
              email: uid === currentUser?.uid ? currentUser.email : uid,
              displayName: uid === currentUser?.uid ? currentUser.displayName : ''
            };
          })
        );
        if (isMounted) {
          setMemberProfiles(profiles);
        }
      } catch (err) {
        console.error("Error loading family member profiles:", err);
      } finally {
        if (isMounted) setMembersLoading(false);
      }
    }

    loadMembers();
    return () => { isMounted = false; };
  }, [familyMembers, currentUser]);

  const handleCopyFamilyId = () => {
    if (!familyId) return;
    navigator.clipboard.writeText(familyId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleJoinFamily = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!inputFamilyId.trim()) {
      setError("Please enter a valid Family ID.");
      return;
    }

    setLoadingAction(true);
    try {
      await joinFamily(inputFamilyId.trim());
      setSuccess("Successfully joined the family!");
      setInputFamilyId('');
    } catch (err) {
      console.error("Error joining family:", err);
      setError(err.message || "Failed to join family. Please check the ID and try again.");
    } finally {
      setLoadingAction(false);
    }
  };

  const handleLeaveFamily = async () => {
    setError('');
    setSuccess('');

    if (!window.confirm("Are you sure you want to leave this family? You will be reset to your own personal family.")) {
      return;
    }

    setLoadingAction(true);
    try {
      await leaveFamily();
      setSuccess("You have left the family and returned to your personal family.");
    } catch (err) {
      console.error("Error leaving family:", err);
      setError(err.message || "Failed to leave family.");
    } finally {
      setLoadingAction(false);
    }
  };

  const isSoloPersonalFamily = familyId === currentUser?.uid && familyMembers.length <= 1;

  return (
    <div className="container animate-fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
        <Users size={32} color="var(--primary)" />
        <h2 style={{ margin: 0 }}>Family Group Management</h2>
      </div>

      {error && (
        <div style={{ 
          color: 'white', 
          background: 'var(--danger)', 
          padding: '1rem', 
          borderRadius: '8px', 
          marginBottom: '1.5rem' 
        }}>
          {error}
        </div>
      )}

      {success && (
        <div style={{ 
          color: 'white', 
          background: 'var(--accent)', 
          padding: '1rem', 
          borderRadius: '8px', 
          marginBottom: '1.5rem' 
        }}>
          {success}
        </div>
      )}

      {/* Family ID Card */}
      <div className="glass-panel" style={{ marginBottom: '2rem' }}>
        <h3 style={{ marginTop: 0, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Shield size={22} color="var(--primary)" />
          Your Family ID
        </h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem', fontSize: '0.95rem' }}>
          Share this unique Family ID with your household members. Once they enter this ID on their account, they will automatically join your family and share vehicles & fuel records.
        </p>

        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '1rem', 
          background: 'rgba(0, 0, 0, 0.25)', 
          padding: '0.75rem 1rem', 
          borderRadius: '8px',
          border: '1px solid var(--surface-border)',
          flexWrap: 'wrap'
        }}>
          <code style={{ 
            fontSize: '1.1rem', 
            fontWeight: '600', 
            color: 'var(--text-primary)', 
            letterSpacing: '0.5px',
            wordBreak: 'break-all',
            flex: 1
          }}>
            {familyId || 'Loading...'}
          </code>

          <button 
            type="button"
            onClick={handleCopyFamilyId}
            className="btn btn-primary"
            style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
            disabled={!familyId}
            title="Copy Family ID to clipboard"
          >
            {copied ? (
              <>
                <Check size={16} /> Copied!
              </>
            ) : (
              <>
                <Copy size={16} /> Copy ID
              </>
            )}
          </button>
        </div>
      </div>

      {/* Family Members List */}
      <div className="glass-panel" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div>
            <h3 style={{ margin: 0 }}>Family Members</h3>
            <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              Members who share access to vehicles and fuel records
            </p>
          </div>
          <span style={{ 
            fontSize: '0.875rem', 
            fontWeight: '600', 
            background: 'rgba(59, 130, 246, 0.15)', 
            color: 'var(--primary)',
            padding: '0.35rem 0.75rem', 
            borderRadius: '16px',
            border: '1px solid rgba(59, 130, 246, 0.3)'
          }}>
            {familyMembers.length} / 10 Members
          </span>
        </div>

        {membersLoading ? (
          <p style={{ color: 'var(--text-secondary)' }}>Loading family members...</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {memberProfiles.map((member) => {
              const isCurrent = member.uid === currentUser?.uid;
              const initial = (member.displayName || member.email || '?').charAt(0).toUpperCase();

              return (
                <li key={member.uid} style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  padding: '1rem', 
                  borderBottom: '1px solid var(--surface-border)',
                  backgroundColor: isCurrent ? 'rgba(59, 130, 246, 0.06)' : 'transparent',
                  borderRadius: '8px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ 
                      width: '42px', 
                      height: '42px', 
                      borderRadius: '50%', 
                      backgroundColor: 'var(--surface-color)', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      fontWeight: 'bold', 
                      color: 'var(--primary)',
                      border: '1px solid var(--surface-border)'
                    }}>
                      {initial}
                    </div>
                    <div>
                      <div style={{ fontWeight: '500', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>{member.displayName || member.email}</span>
                        {isCurrent && (
                          <span style={{ 
                            fontSize: '0.75rem', 
                            padding: '0.15rem 0.5rem', 
                            background: 'var(--primary)', 
                            color: 'white', 
                            borderRadius: '10px' 
                          }}>
                            You
                          </span>
                        )}
                      </div>
                      {member.displayName && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          {member.email}
                        </div>
                      )}
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                        UID: {member.uid}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Info notice about 10 member limit */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'flex-start', 
          gap: '0.75rem', 
          marginTop: '1.5rem', 
          padding: '1rem', 
          backgroundColor: 'rgba(255, 255, 255, 0.03)', 
          borderRadius: '8px', 
          fontSize: '0.85rem', 
          color: 'var(--text-secondary)',
          border: '1px solid var(--surface-border)'
        }}>
          <Info size={18} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--primary)' }} />
          <span>
            <strong>Note on Capacity:</strong> Families support up to 10 members in accordance with Firestore querying limits. All members within the family can view and log fuel entries collectively.
          </span>
        </div>

        {/* Leave Family Action */}
        {!isSoloPersonalFamily && (
          <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--surface-border)' }}>
            <button 
              type="button" 
              onClick={handleLeaveFamily}
              disabled={loadingAction}
              className="btn"
              style={{ 
                background: 'rgba(239, 68, 68, 0.15)', 
                color: 'var(--danger)', 
                border: '1px solid var(--danger)',
                fontSize: '0.875rem'
              }}
            >
              <LogOut size={16} /> Leave Family & Reset to Personal Family
            </button>
          </div>
        )}
      </div>

      {/* Join Another Family Card */}
      <div className="glass-panel">
        <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <UserPlus size={20} />
          Join Another Family
        </h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
          Have a Family ID from someone else? Paste it below to join their family group.
        </p>

        <form onSubmit={handleJoinFamily} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <input 
            type="text" 
            className="form-input" 
            placeholder="Paste Family ID here..." 
            value={inputFamilyId}
            onChange={(e) => setInputFamilyId(e.target.value)}
            disabled={loadingAction}
            required
            style={{ flex: 1, minWidth: '240px' }}
          />
          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={loadingAction || !inputFamilyId.trim()}
            style={{ whiteSpace: 'nowrap' }}
          >
            {loadingAction ? 'Joining...' : 'Join Family'}
          </button>
        </form>
      </div>
    </div>
  );
}
