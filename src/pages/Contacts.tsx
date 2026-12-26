import { useMemo, useState, type FormEvent } from 'react';
import {
  Pencil,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ConfirmDialog, Modal } from '../components/Modal';
import { TagInput } from '../components/TagInput';
import { EmptyState, PageHeader } from '../components/ui';
import { useApp } from '../context/AppContext';
import {
  categoryCounts,
  cn,
  emailLooksValid,
  initials,
  makeId,
  normalizeTags,
  tagOptions,
  todayISO,
} from '../lib/utils';
import {
  CONTACT_CATEGORIES,
  type Contact,
  type ContactCategory,
  type SubscriptionStatus,
} from '../types';

type StatusFilter = 'all' | SubscriptionStatus;
type CategoryFilter = 'all' | ContactCategory;

const STATUS_LABELS: Record<SubscriptionStatus, string> = {
  subscribed: 'Subscribed',
  pending: 'Pending',
  unsubscribed: 'Unsubscribed',
};

export function Contacts() {
  const { contacts, addContact, updateContact, deleteContact, showToast } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [tag, setTag] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const counts = useMemo(() => categoryCounts(contacts), [contacts]);
  const tags = useMemo(() => tagOptions(contacts), [contacts]);

  const statusCounts = useMemo(
    () => ({
      subscribed: contacts.filter((contact) => contact.status === 'subscribed').length,
      pending: contacts.filter((contact) => contact.status === 'pending').length,
      unsubscribed: contacts.filter((contact) => contact.status === 'unsubscribed').length,
    }),
    [contacts],
  );

  const hasFilters =
    search.trim() !== '' || category !== 'all' || status !== 'all' || tag !== 'all';

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return contacts.filter((contact) => {
      if (category !== 'all' && contact.category !== category) return false;
      if (status !== 'all' && contact.status !== status) return false;
      if (tag !== 'all' && !contact.tags.includes(tag)) return false;
      if (query) {
        const haystack =
          `${contact.name} ${contact.email} ${contact.organization} ${contact.category} ${contact.tags.join(' ')}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [contacts, category, status, tag, search]);

  const deleteTarget = contacts.find((contact) => contact.id === deleteId) ?? null;

  const clearFilters = () => {
    setSearch('');
    setCategory('all');
    setStatus('all');
    setTag('all');
  };

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (contact: Contact) => {
    setEditing(contact);
    setModalOpen(true);
  };

  const activeSegment = (nextCategory: CategoryFilter, nextStatus: StatusFilter, nextTag: string) =>
    category === nextCategory && status === nextStatus && tag === nextTag;

  const handleSave = (contact: Contact) => {
    if (editing) {
      updateContact(contact);
      showToast(`${contact.name} updated.`);
    } else {
      addContact(contact);
      showToast(`${contact.name} added to your audience.`);
    }
    setModalOpen(false);
    setEditing(null);
  };

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Audience"
        title="Contacts & audiences"
        subtitle="Manage your local contact list, add tags, and build segments for targeted campaigns."
        actions={
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <UserPlus size={17} aria-hidden="true" />
            Add contact
          </button>
        }
      />

      <div className="contacts-layout">
        <aside className="card segments-card" aria-label="Segments">
          <div className="segments-head">
            <h2 className="card-title">Segments</h2>
            <p className="card-subtitle">Click a segment to filter the contact list.</p>
          </div>

          <div className="segment-group">
            <div className="segment-group-label">Status</div>
            <button
              type="button"
              className={cn(
                'segment-row',
                activeSegment('all', 'all', 'all') && !search.trim() && 'is-active',
              )}
              onClick={() => {
                setCategory('all');
                setStatus('all');
                setTag('all');
              }}
            >
              <span className="segment-row-label">All contacts</span>
              <span className="segment-row-count">{contacts.length}</span>
            </button>
            {(['subscribed', 'pending', 'unsubscribed'] as SubscriptionStatus[]).map((item) => (
              <button
                key={item}
                type="button"
                className={cn(
                  'segment-row',
                  activeSegment('all', item, 'all') && 'is-active',
                )}
                onClick={() => {
                  setCategory('all');
                  setStatus(item);
                  setTag('all');
                }}
              >
                <span className="segment-row-label">
                  <i className={cn('legend-dot', `legend-dot-${item === 'subscribed' ? 'green' : item === 'pending' ? 'amber' : 'muted'}`)} />
                  {STATUS_LABELS[item]}
                </span>
                <span className="segment-row-count">{statusCounts[item]}</span>
              </button>
            ))}
          </div>

          <div className="segment-group">
            <div className="segment-group-label">Categories</div>
            {CONTACT_CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                className={cn('segment-row', activeSegment(item, 'all', 'all') && 'is-active')}
                onClick={() => {
                  setCategory(item);
                  setStatus('all');
                  setTag('all');
                }}
              >
                <span className="segment-row-label">{item}</span>
                <span className="segment-row-count">{counts[item]}</span>
              </button>
            ))}
          </div>

          <div className="segment-group">
            <div className="segment-group-label">Tags</div>
            {tags.length > 0 ? (
              <div className="tag-cloud">
                {tags.slice(0, 14).map((item) => (
                  <button
                    key={item.tag}
                    type="button"
                    className={cn('tag-pill', tag === item.tag && 'is-active')}
                    aria-pressed={tag === item.tag}
                    onClick={() => {
                      setTag(tag === item.tag ? 'all' : item.tag);
                    }}
                  >
                    {item.tag}
                    <span>{item.count}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="muted-copy">No tags yet. Add tags when you create a contact.</p>
            )}
          </div>
        </aside>

        <section className="card contacts-main">
          <div className="contacts-toolbar">
            <div className="search-box">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, email, or organization"
                aria-label="Search contacts"
              />
            </div>
            <div className="toolbar-selects">
              <select
                className="select"
                value={category}
                onChange={(event) => setCategory(event.target.value as CategoryFilter)}
                aria-label="Filter by category"
              >
                <option value="all">All categories</option>
                {CONTACT_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <select
                className="select"
                value={status}
                onChange={(event) => setStatus(event.target.value as StatusFilter)}
                aria-label="Filter by subscription status"
              >
                <option value="all">All statuses</option>
                <option value="subscribed">Subscribed</option>
                <option value="pending">Pending</option>
                <option value="unsubscribed">Unsubscribed</option>
              </select>
              <select
                className="select"
                value={tag}
                onChange={(event) => setTag(event.target.value)}
                aria-label="Filter by tag"
              >
                <option value="all">All tags</option>
                {tags.map((item) => (
                  <option key={item.tag} value={item.tag}>
                    #{item.tag} ({item.count})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="contacts-result-bar">
            <p className="contacts-count" aria-live="polite">
              Showing <strong>{filtered.length}</strong> of <strong>{contacts.length}</strong>{' '}
              contacts
            </p>
            {hasFilters ? (
              <button type="button" className="text-btn" onClick={clearFilters}>
                <X size={14} aria-hidden="true" />
                Clear filters
              </button>
            ) : null}
          </div>

          {filtered.length > 0 ? (
            <div className="table-scroll">
              <table className="data-table contacts-table">
                <thead>
                  <tr>
                    <th>Contact</th>
                    <th className="hide-lg">Organization</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th className="hide-md">Tags</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((contact) => (
                    <tr key={contact.id}>
                      <td>
                        <div className="contact-cell">
                          <span
                            className={cn(
                              'contact-avatar',
                              `avatar-${contact.category.toLowerCase()}`,
                            )}
                            aria-hidden="true"
                          >
                            {initials(contact.name)}
                          </span>
                          <span className="contact-identity">
                            <span className="contact-name">{contact.name}</span>
                            <a className="contact-email" href={`mailto:${contact.email}`}>
                              {contact.email}
                            </a>
                          </span>
                        </div>
                      </td>
                      <td className="hide-lg table-muted">
                        {contact.organization || <span className="muted">—</span>}
                      </td>
                      <td>
                        <span className="chip chip-soft">{contact.category}</span>
                      </td>
                      <td>
                        <span className={cn('sub-badge', `sub-${contact.status}`)}>
                          <i aria-hidden="true" />
                          {STATUS_LABELS[contact.status]}
                        </span>
                      </td>
                      <td className="hide-md contact-tags-cell">
                        <div className="cell-tags">
                          {contact.tags.slice(0, 2).map((item) => (
                            <span key={item} className="tag-chip tag-chip-static">
                              {item}
                            </span>
                          ))}
                          {contact.tags.length > 2 ? (
                            <span
                              className="tag-more"
                              title={contact.tags.slice(2).join(', ')}
                            >
                              +{contact.tags.length - 2}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="cell-actions">
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-btn icon-btn-sm"
                            onClick={() => openEdit(contact)}
                            aria-label={`Edit ${contact.name}`}
                            title="Edit contact"
                          >
                            <Pencil size={15} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-sm icon-btn-danger"
                            onClick={() => setDeleteId(contact.id)}
                            aria-label={`Delete ${contact.name}`}
                            title="Delete contact"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={Users}
              title={contacts.length === 0 ? 'No contacts yet' : 'No contacts match these filters'}
              description={
                contacts.length === 0
                  ? 'Add your first contact to start building audience segments.'
                  : 'Try a different search, or clear the filters to see your full list.'
              }
              action={
                contacts.length === 0 ? (
                  <button type="button" className="btn btn-primary" onClick={openAdd}>
                    <UserPlus size={16} aria-hidden="true" />
                    Add contact
                  </button>
                ) : (
                  <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                    Clear filters
                  </button>
                )
              }
            />
          )}
        </section>
      </div>

      {modalOpen ? (
        <ContactModal
          key={editing?.id ?? 'new-contact'}
          contact={editing}
          contacts={contacts}
          tagSuggestions={tags.map((item) => item.tag)}
          onSave={handleSave}
          onClose={() => {
            setModalOpen(false);
            setEditing(null);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove this contact?"
        description={
          deleteTarget ? (
            <>
              <strong>{deleteTarget.name}</strong> ({deleteTarget.email}) will be removed from your
              local audience. Campaigns that target their segment will update automatically. This
              cannot be undone.
            </>
          ) : null
        }
        confirmLabel="Remove contact"
        tone="danger"
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteContact(deleteTarget.id);
          showToast(`${deleteTarget.name} removed from your audience.`);
          setDeleteId(null);
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Add / edit contact                                                  */
/* ------------------------------------------------------------------ */

interface ContactFormValues {
  name: string;
  email: string;
  organization: string;
  category: ContactCategory;
  status: SubscriptionStatus;
  tags: string[];
}

function ContactModal({
  contact,
  contacts,
  tagSuggestions,
  onSave,
  onClose,
}: {
  contact: Contact | null;
  contacts: Contact[];
  tagSuggestions: string[];
  onSave: (contact: Contact) => void;
  onClose: () => void;
}) {
  const [values, setValues] = useState<ContactFormValues>(() => ({
    name: contact?.name ?? '',
    email: contact?.email ?? '',
    organization: contact?.organization ?? '',
    category: contact?.category ?? 'Customers',
    status: contact?.status ?? 'subscribed',
    tags: contact?.tags ?? [],
  }));
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: { name?: string; email?: string } = {};
    const name = values.name.trim();
    const email = values.email.trim().toLowerCase();
    if (!name) nextErrors.name = 'Add a contact name.';
    if (!email) {
      nextErrors.email = 'Add an email address.';
    } else if (!emailLooksValid(email)) {
      nextErrors.email = 'Enter a valid email address, like name@example.com.';
    } else if (
      contacts.some(
        (item) => item.id !== contact?.id && item.email.toLowerCase() === email,
      )
    ) {
      nextErrors.email = 'A contact with this email already exists.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSave({
      id: contact?.id ?? makeId('con'),
      name,
      email,
      organization: values.organization.trim(),
      category: values.category,
      status: values.status,
      tags: normalizeTags(values.tags),
      joinedAt: contact?.joinedAt ?? todayISO(),
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={contact ? 'Edit contact' : 'Add contact'}
      subtitle={
        contact
          ? 'Update details, subscription status, or tags for this contact.'
          : 'Add someone to your local audience. No external service is contacted.'
      }
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="contact-form" className="btn btn-primary">
            {contact ? 'Save changes' : 'Add contact'}
          </button>
        </>
      }
    >
      <form id="contact-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="contact-name">Full name</label>
          <input
            id="contact-name"
            className={cn('input', errors.name && 'has-error')}
            value={values.name}
            onChange={(event) => {
              setValues((prev) => ({ ...prev, name: event.target.value }));
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            placeholder="e.g. Elena Vasquez"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'contact-name-error' : undefined}
            autoFocus
          />
          {errors.name ? (
            <p className="field-error" id="contact-name-error" role="alert">
              {errors.name}
            </p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="contact-email">Email address</label>
          <input
            id="contact-email"
            type="email"
            className={cn('input', errors.email && 'has-error')}
            value={values.email}
            onChange={(event) => {
              setValues((prev) => ({ ...prev, email: event.target.value }));
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            placeholder="name@example.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'contact-email-error' : undefined}
          />
          {errors.email ? (
            <p className="field-error" id="contact-email-error" role="alert">
              {errors.email}
            </p>
          ) : null}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="contact-org">Organization</label>
            <input
              id="contact-org"
              className="input"
              value={values.organization}
              onChange={(event) =>
                setValues((prev) => ({ ...prev, organization: event.target.value }))
              }
              placeholder="e.g. Linden & Co."
            />
          </div>
          <div className="field">
            <label htmlFor="contact-category">Audience category</label>
            <select
              id="contact-category"
              className="select"
              value={values.category}
              onChange={(event) =>
                setValues((prev) => ({
                  ...prev,
                  category: event.target.value as ContactCategory,
                }))
              }
            >
              {CONTACT_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="contact-status">Subscription status</label>
          <select
            id="contact-status"
            className="select"
            value={values.status}
            onChange={(event) =>
              setValues((prev) => ({
                ...prev,
                status: event.target.value as SubscriptionStatus,
              }))
            }
          >
            <option value="subscribed">Subscribed</option>
            <option value="pending">Pending</option>
            <option value="unsubscribed">Unsubscribed</option>
          </select>
          <p className="field-hint">Only subscribed contacts are counted in campaign audiences.</p>
        </div>

        <div className="field">
          <span className="field-label">Tags</span>
          <TagInput
            value={values.tags}
            onChange={(nextTags) => setValues((prev) => ({ ...prev, tags: nextTags }))}
            suggestions={tagSuggestions}
          />
          <p className="field-hint">
            Use tags to group contacts across categories, then target them in campaigns.
          </p>
        </div>
      </form>
    </Modal>
  );
}
