'use client';

import { useCallback, useEffect, useState } from 'react';
import { Icon } from '@/components/Icon';
import { useT } from '@/lib/i18n';

export type TrustedContact = { name: string; phone: string; id: string };

const STORAGE_KEY = 'sheeko_trusted_contacts';

export function useTrustedContacts() {
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setContacts(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to load trusted contacts:', e);
      }
    }
    setLoaded(true);
  }, []);

  const save = useCallback((updated: TrustedContact[]) => {
    setContacts(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, []);

  const add = useCallback((name: string, phone: string) => {
    const sanitized = phone.replace(/\D/g, '');
    if (!sanitized || sanitized.length < 7) return false;
    const newContact: TrustedContact = {
      id: Date.now().toString(),
      name: name || `Contact ${contacts.length + 1}`,
      phone: sanitized,
    };
    save([...contacts, newContact]);
    return true;
  }, [contacts, save]);

  const remove = useCallback((id: string) => {
    save(contacts.filter((c) => c.id !== id));
  }, [contacts, save]);

  return { contacts, loaded, add, remove };
}

export function TrustedContactsManager({ contacts, onAdd, onRemove }: { 
  contacts: TrustedContact[];
  onAdd: (name: string, phone: string) => boolean;
  onRemove: (id: string) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const t = useT();

  const handleAdd = useCallback(() => {
    setError('');
    if (!phone.trim()) {
      setError(t('ስልክ ቁጥር ያስገቡ'));
      return;
    }
    if (onAdd(name, phone)) {
      setName('');
      setPhone('');
      setShowForm(false);
    } else {
      setError(t('ልክ ያለ ስልክ ቁጥር ያስገቡ'));
    }
  }, [name, phone, onAdd, t]);

  const handleBrowserContacts = useCallback(async () => {
    if (!('contacts' in navigator)) {
      setError(t('ሞላ የመረጃ ተስተካክ ይህ አሳሪ ላይ ተደግ አይ'));
      return;
    }
    try {
      const props = ['name', 'tel'];
      const opts = { multiple: true };
      const contacts_api = (navigator as any).contacts;
      const selected = await contacts_api.select(props, opts);
      
      let added = 0;
      for (const contact of selected) {
        if (contact.tel && contact.tel.length > 0) {
          const phone = contact.tel[0];
          const name = contact.name ? contact.name[0] : '';
          if (onAdd(name, phone)) added++;
        }
      }
      
      if (added > 0) {
        setShowForm(false);
      } else {
        setError(t('ተመጣጥንአልተገናኘም'));
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) {
        setError(t('የመረጃ መቅረጫ ፈተና አልተገናኘም'));
      }
    }
  }, [onAdd, t]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Trusted Contacts List */}
      {contacts.length > 0 && (
        <div style={{ padding: '12px', backgroundColor: '#f9f9f9', borderRadius: '8px' }}>
          <div className="row small" style={{ fontWeight: 600, marginBottom: '8px', color: '#333' }}>
            <Icon name="user" size={14} /> {t('የታመኑ ሰዎች')} ({contacts.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {contacts.map((contact) => (
              <div
                key={contact.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 10px',
                  backgroundColor: '#fff',
                  borderRadius: '6px',
                  fontSize: '13px',
                  border: '1px solid #e0e0e0',
                }}
              >
                <div>
                  <div style={{ fontWeight: 500, color: '#333' }}>{contact.name}</div>
                  <div style={{ fontSize: '12px', color: '#666' }}>{contact.phone}</div>
                </div>
                <button
                  onClick={() => onRemove(contact.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#d32f2f',
                    cursor: 'pointer',
                    padding: '4px',
                    fontSize: '18px',
                  }}
                  title={t('ሰርዝ')}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Contact Form / Buttons */}
      {!showForm ? (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            onClick={() => setShowForm(true)}
            style={{
              flex: 1,
              minHeight: 40,
              padding: '10px 12px',
              backgroundColor: '#4CAF50',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 500,
            }}
          >
            + {t('ተመጣጥን ጨምር')}
          </button>
          {'contacts' in navigator && (
            <button
              onClick={handleBrowserContacts}
              style={{
                flex: 1,
                minHeight: 40,
                padding: '10px 12px',
                backgroundColor: '#2196F3',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: 500,
              }}
            >
              📱 {t('ከስልክ ምረጫ')}
            </button>
          )}
        </div>
      ) : (
        <div style={{ padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            type="text"
            placeholder={t('ስም (አማራጅ)')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{
              padding: '10px',
              border: '1px solid #ddd',
              borderRadius: '6px',
              fontSize: '13px',
              fontFamily: 'inherit',
            }}
          />
          <input
            type="tel"
            placeholder={t('ስልክ ቁጥር')}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            style={{
              padding: '10px',
              border: '1px solid #ddd',
              borderRadius: '6px',
              fontSize: '13px',
              fontFamily: 'inherit',
            }}
          />
          {error && <div style={{ color: '#d32f2f', fontSize: '12px' }}>{error}</div>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={handleAdd}
              style={{
                flex: 1,
                padding: '10px',
                backgroundColor: '#4CAF50',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: 500,
              }}
            >
              {t('ያስቀምጡ')}
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setError('');
                setName('');
                setPhone('');
              }}
              style={{
                flex: 1,
                padding: '10px',
                backgroundColor: '#999',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: 500,
              }}
            >
              {t('ሰርዝ')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
