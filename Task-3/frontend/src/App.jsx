import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';

// --- API Configuration ---
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';
const api = axios.create({ baseURL: API_BASE });

// --- Main App Component ---
// This component manages the overall application state, 
// like which view is active and any global alerts.
export default function App() {
  const [currentView, setCurrentView] = useState('inventory'); // 'inventory', 'members', 'loans'
  const [alert, setAlert] = useState(null); // { type, message }

  // Global alert function to pass to children
  function showAlert(type, message, ms = 4000) {
    setAlert({ type, message });
    if (ms) setTimeout(() => setAlert(null), ms);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
        
        {/* --- Header & Navigation --- */}
        <header className="mb-6 pb-4 border-b border-slate-200">
          <h1 className="text-3xl font-bold text-indigo-700">Library Management System</h1>
          <nav className="mt-4 flex space-x-2">
            <NavButton 
              label="Book Inventory" 
              isActive={currentView === 'inventory'} 
              onClick={() => setCurrentView('inventory')} 
            />
            <NavButton 
              label="Members" 
              isActive={currentView === 'members'} 
              onClick={() => setCurrentView('members')} 
            />
            <NavButton 
              label="Active Loans" 
              isActive={currentView === 'loans'} 
              onClick={() => setCurrentView('loans')} 
            />
          </nav>
        </header>

        {/* --- Global Alert --- */}
        {alert && (
          <CustomAlert 
            type={alert.type} 
            message={alert.message} 
            onClose={() => setAlert(null)}
          />
        )}

        {/* --- Main Content Area (View Switching) --- */}
        <main>
          {currentView === 'inventory' && <BookInventoryView showAlert={showAlert} />}
          {currentView === 'members' && <MembersView showAlert={showAlert} />}
          {currentView === 'loans' && <LoansView showAlert={showAlert} />}
        </main>
        
      </div>
    </div>
  );
}

// --- Navigation Button Component ---
function NavButton({ label, isActive, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
        ${isActive
          ? 'bg-indigo-600 text-white shadow-sm'
          : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
        }`}
    >
      {label}
    </button>
  );
}

// --- Global Alert Component ---
function CustomAlert({ type, message, onClose }) {
  const isSuccess = type === 'success';
  const bgColor = isSuccess ? 'bg-green-50 border-green-200' : 'bg-rose-50 border-rose-200';
  const textColor = isSuccess ? 'text-green-800' : 'text-rose-800';

  return (
    <div className={`mb-4 p-4 rounded-lg border ${bgColor} ${textColor} flex justify-between items-center shadow-sm`}>
      <p>{message}</p>
      <button onClick={onClose} className="ml-4 text-xl font-light leading-none hover:opacity-70">&times;</button>
    </div>
  );
}

// --- 1. BOOK INVENTORY VIEW ---
// This is the main view for managing book metadata and stock.
// It also controls opening the modals for 'Checkout' and 'Manage Copies'.
function BookInventoryView({ showAlert }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // State for the "Add Book Metadata" form
  const [form, setForm] = useState({ title: '', author: '', genre: '', isbn: '' });
  
  // State for controlling which modal is open
  const [checkoutModalBook, setCheckoutModalBook] = useState(null);
  const [manageCopiesModalBook, setManageCopiesModalBook] = useState(null);

  // Fetch books on component load
  useEffect(() => { fetchBooks(); }, []);

  async function fetchBooks() {
    setLoading(true);
    try {
      const res = await api.get('/books');
      setBooks(res.data || []);
    } catch (err) {
      showAlert('error', 'Failed to load books');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  // Handle "Add Book Metadata" form
  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.author.trim()) {
      return showAlert('error', 'Title and author required');
    }
    try {
      const payload = {
        title: form.title.trim(),
        author: form.author.trim(),
        genre: form.genre.trim() || undefined,
        isbn: form.isbn.trim() || undefined,
      };
      const res = await api.post('/books', payload);
      // Add new book to list with 0 stock
      setBooks(prev => [{ ...res.data, totalStock: 0, availableStock: 0 }, ...prev]);
      setForm({ title: '', author: '', genre: '', isbn: '' });
      showAlert('success', 'Book metadata added');
    } catch (err) {
      const message = err?.response?.data?.error || 'Failed to add book metadata';
      showAlert('error', message);
    }
  }

  // When a modal action is successful, refresh the book list
  function onModalSuccess() {
    fetchBooks();
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* --- Add Book Metadata Form --- */}
      <form onSubmit={handleSubmit} className="md:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-xl font-semibold mb-4 text-slate-800">Add New Book (Metadata)</h2>
        <Input label="Title *" name="title" value={form.title} onChange={(e) => setForm(f => ({...f, title: e.target.value}))} />
        <Input label="Author *" name="author" value={form.author} onChange={(e) => setForm(f => ({...f, author: e.target.value}))} />
        <Input label="ISBN" name="isbn" value={form.isbn} onChange={(e) => setForm(f => ({...f, isbn: e.target.value}))} />
        <Input label="Genre" name="genre" value={form.genre} onChange={(e) => setForm(f => ({...f, genre: e.target.value}))} />
        <div className="flex gap-2 mt-4">
          <button type="submit" className="flex-1 rounded-md bg-indigo-600 text-white px-4 py-2 text-sm font-medium hover:bg-indigo-700 shadow-sm">Add Book</button>
          <button type="button" onClick={() => setForm({ title: '', author: '', genre: '', isbn: '' })} className="px-4 py-2 rounded-md border text-sm hover:bg-slate-50">Clear</button>
        </div>
      </form>

      {/* --- Book Stock Table --- */}
      <section className="md:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-200 overflow-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-slate-800">Book Stock</h2>
          <button onClick={fetchBooks} disabled={loading} className="text-sm px-3 py-1 rounded-md border hover:bg-slate-50 disabled:opacity-50">Refresh</button>
        </div>
        
        {loading ? (
          <div className="text-center py-10 text-slate-500">Loading...</div>
        ) : books.length === 0 ? (
          <div className="text-center py-10 text-slate-500">No books found. Add book metadata to get started.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="pb-2 pr-4">Title</th>
                  <th className="pb-2 pr-4">Author</th>
                  <th className="pb-2 text-center">Available</th>
                  <th className="pb-2 text-center">Total</th>
                  <th className="pb-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {books.map(book => (
                  <tr key={book._id} className="border-t border-slate-100">
                    <td className="py-3 pr-4 font-medium">{book.title}</td>
                    <td className="py-3 pr-4 text-slate-600">{book.author}</td>
                    <td className="py-3 text-center">
                      <span className={`font-bold ${book.availableStock > 0 ? 'text-green-600' : 'text-rose-600'}`}>
                        {book.availableStock}
                      </span>
                    </td>
                    <td className="py-3 text-center font-medium">{book.totalStock}</td>
                    <td className="py-3 text-right space-x-2">
                      <button 
                        onClick={() => setManageCopiesModalBook(book)} 
                        className="px-2 py-1 text-xs font-medium text-indigo-700 rounded-md bg-indigo-50 hover:bg-indigo-100"
                      >
                        Manage Copies
                      </button>
                      <button 
                        onClick={() => setCheckoutModalBook(book)}
                        disabled={book.availableStock === 0}
                        className="px-2 py-1 text-xs font-medium text-green-700 rounded-md bg-green-50 hover:bg-green-100 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Checkout
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* --- Modals --- */}
      {manageCopiesModalBook && (
        <ManageCopiesModal
          book={manageCopiesModalBook}
          onClose={() => setManageCopiesModalBook(null)}
          showAlert={showAlert}
          onSuccess={onModalSuccess}
        />
      )}
      {checkoutModalBook && (
        <CheckoutModal
          book={checkoutModalBook}
          onClose={() => setCheckoutModalBook(null)}
          showAlert={showAlert}
          onSuccess={onModalSuccess}
        />
      )}
    </div>
  );
}

// --- 2. MEMBERS VIEW ---
// A separate "page" to view and add library members.
function MembersView({ showAlert }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', email: '', memberId: '' });

  useEffect(() => { fetchMembers(); }, []);

  async function fetchMembers() {
    setLoading(true);
    try {
      const res = await api.get('/members');
      setMembers(res.data || []);
    } catch (err) {
      showAlert('error', 'Failed to load members');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.memberId.trim()) {
      return showAlert('error', 'All fields are required');
    }
    try {
      const res = await api.post('/members', form);
      setMembers(prev => [res.data, ...prev]);
      setForm({ name: '', email: '', memberId: '' });
      showAlert('success', 'Member added successfully');
    } catch (err) {
      showAlert('error', err?.response?.data?.error || 'Failed to add member');
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <form onSubmit={handleSubmit} className="md:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-xl font-semibold mb-4 text-slate-800">Add New Member</h2>
        <Input label="Name *" name="name" value={form.name} onChange={(e) => setForm(f => ({...f, name: e.target.value}))} />
        <Input label="Email *" name="email" type="email" value={form.email} onChange={(e) => setForm(f => ({...f, email: e.target.value}))} />
        <Input label="Member ID *" name="memberId" value={form.memberId} onChange={(e) => setForm(f => ({...f, memberId: e.target.value}))} />
        <button type="submit" className="w-full mt-4 rounded-md bg-indigo-600 text-white px-4 py-2 text-sm font-medium hover:bg-indigo-700 shadow-sm">Add Member</button>
      </form>
      
      <section className="md:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-200 overflow-auto">
        <h2 className="text-xl font-semibold mb-4 text-slate-800">All Members</h2>
        {loading ? (
          <div className="text-center py-10 text-slate-500">Loading...</div>
        ) : members.length === 0 ? (
          <div className="text-center py-10 text-slate-500">No members found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="pb-2 pr-4">Name</th>
                  <th className="pb-2 pr-4">Email</th>
                  <th className="pb-2 pr-4">Member ID</th>
                </tr>
              </thead>
              <tbody>
                {members.map(member => (
                  <tr key={member._id} className="border-t border-slate-100">
                    <td className="py-3 pr-4 font-medium">{member.name}</td>
                    <td className="py-3 pr-4 text-slate-600">{member.email}</td>
                    <td className="py-3 pr-4 text-slate-600">{member.memberId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

// --- 3. LOANS VIEW ---
// A separate "page" to view all active and past loans.
// Allows returning active loans.
function LoansView({ showAlert }) {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchLoans(); }, []);

  async function fetchLoans() {
    setLoading(true);
    try {
      const res = await api.get('/loans');
      setLoans(res.data || []);
    } catch (err) {
      showAlert('error', 'Failed to load loans');
    } finally {
      setLoading(false);
    }
  }

  async function handleReturn(loanId) {
    try {
      await api.post(`/loans/return/${loanId}`);
      showAlert('success', 'Book returned successfully');
      fetchLoans(); // Refresh the list
    } catch (err) {
      showAlert('error', err?.response?.data?.error || 'Failed to return book');
    }
  }
  
  const activeLoans = useMemo(() => loans.filter(l => !l.returnDate), [loans]);
  const pastLoans = useMemo(() => loans.filter(l => l.returnDate), [loans]);

  return (
    <div className="space-y-6">
      <LoanSection 
        title="Active Loans" 
        loans={activeLoans} 
        loading={loading}
        onReturn={handleReturn}
        emptyMessage="No active loans."
      />
      <LoanSection 
        title="Past Loans" 
        loans={pastLoans} 
        loading={loading}
        emptyMessage="No past loan history."
      />
    </div>
  );
}

// --- Sub-component for LoansView ---
function LoanSection({ title, loans, loading, onReturn, emptyMessage }) {
  return (
    <section className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 overflow-auto">
      <h2 className="text-xl font-semibold mb-4 text-slate-800">{title}</h2>
      {loading ? (
        <div className="text-center py-10 text-slate-500">Loading...</div>
      ) : loans.length === 0 ? (
        <div className="text-center py-10 text-slate-500">{emptyMessage}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full table-auto text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="pb-2 pr-4">Book</th>
                <th className="pb-2 pr-4">Member</th>
                <th className="pb-2 pr-4">Checked Out</th>
                <th className="pb-2 pr-4">Due Date</th>
                <th className="pb-2 pr-4">{onReturn ? 'Return' : 'Returned On'}</th>
              </tr>
            </thead>
            <tbody>
              {loans.map(loan => (
                <tr key={loan._id} className="border-t border-slate-100">
                  <td className="py-3 pr-4 font-medium">{loan.bookCopy?.book?.title || 'Unknown Book'}</td>
                  <td className="py-3 pr-4 text-slate-600">{loan.member?.name || 'Unknown Member'}</td>
                  <td className="py-3 pr-4 text-slate-600">{new Date(loan.checkoutDate).toLocaleDateString()}</td>
                  <td className="py-3 pr-4 text-slate-600">{new Date(loan.dueDate).toLocaleDateString()}</td>
                  <td className="py-3 pr-4">
                    {onReturn ? (
                      <button 
                        onClick={() => handleReturn(loan._id)}
                        className="px-2 py-1 text-xs font-medium text-blue-700 rounded-md bg-blue-50 hover:bg-blue-100"
                      >
                        Return Book
                      </button>
                    ) : (
                      <span className="text-slate-600">{new Date(loan.returnDate).toLocaleDateString()}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}


// --- MODAL: Manage Copies ---
function ManageCopiesModal({ book, onClose, showAlert, onSuccess }) {
  const [copies, setCopies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [identifier, setIdentifier] = useState('');

  useEffect(() => { fetchCopies(); }, [book._id]);

  async function fetchCopies() {
    setLoading(true);
    try {
      const res = await api.get(`/inventory/${book._id}`);
      setCopies(res.data || []);
    } catch (err) {
      showAlert('error', 'Failed to load copies');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddCopy(e) {
    e.preventDefault();
    if (!identifier.trim()) return showAlert('error', 'Copy Identifier is required');
    try {
      await api.post('/inventory', { bookId: book._id, copyIdentifier: identifier });
      setIdentifier('');
      fetchCopies(); // Refresh list of copies
      onSuccess();   // Refresh main book list
      showAlert('success', 'Copy added');
    } catch (err) {
      showAlert('error', err?.response?.data?.error || 'Failed to add copy');
    }
  }

  async function handleDeleteCopy(copyId) {
    // Note: Replaced confirm() with immediate action. 
    // A custom confirm modal would be ideal in a real app.
    try {
      await api.delete(`/inventory/${copyId}`);
      fetchCopies(); // Refresh list of copies
      onSuccess();   // Refresh main book list
      showAlert('success', 'Copy deleted');
    } catch (err) {
      showAlert('error', err?.response?.data?.error || 'Failed to delete copy');
    }
  }

  return (
    <Modal onClose={onClose} title={`Manage Copies: ${book.title}`}>
      <form onSubmit={handleAddCopy} className="flex gap-2 mb-4">
        <Input 
          label="New Copy Identifier (e.g., Barcode)" 
          name="identifier" 
          value={identifier} 
          onChange={(e) => setIdentifier(e.target.value)} 
          className="flex-1"
          hideLabel
        />
        <button type="submit" className="rounded-md bg-indigo-600 text-white px-4 py-2 text-sm font-medium hover:bg-indigo-700">Add Copy</button>
      </form>
      
      <h4 className="font-semibold mb-2">Existing Copies ({copies.length})</h4>
      <div className="max-h-60 overflow-y-auto pr-2">
        {loading ? (
          <div>Loading copies...</div>
        ) : copies.length === 0 ? (
          <div className="text-slate-500">No copies found for this book.</div>
        ) : (
          <ul className="space-y-2">
            {copies.map(copy => (
              <li key={copy._id} className="flex justify-between items-center p-2 rounded-md bg-slate-50 border">
                <div>
                  <span className="font-medium text-slate-800">{copy.copyIdentifier}</span>
                  <span className={`ml-2 text-xs font-medium px-2 py-0.5 rounded-full ${
                    copy.status === 'Available' ? 'bg-green-100 text-green-800' :
                    copy.status === 'On Loan' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-slate-100 text-slate-800'
                  }`}>
                    {copy.status}
                  </span>
                </div>
                <button 
                  onClick={() => handleDeleteCopy(copy._id)}
                  disabled={copy.status === 'On Loan'}
                  className="text-xs text-rose-600 hover:underline disabled:opacity-50"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}

// --- MODAL: Checkout Book ---
function CheckoutModal({ book, onClose, showAlert, onSuccess }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMember, setSelectedMember] = useState('');

  useEffect(() => {
    async function fetchMembers() {
      setLoading(true);
      try {
        const res = await api.get('/members');
        setMembers(res.data || []);
      } catch (err) {
        showAlert('error', 'Failed to load members');
      } finally {
        setLoading(false);
      }
    }
    fetchMembers();
  }, []);

  async function handleCheckout(e) {
    e.preventDefault();
    if (!selectedMember) return showAlert('error', 'Please select a member');
    try {
      await api.post('/loans/checkout', {
        bookId: book._id,
        memberId: selectedMember
      });
      showAlert('success', `Checked out "${book.title}"`);
      onSuccess(); // Refresh book list
      onClose();   // Close modal
    } catch (err) {
      showAlert('error', err?.response?.data?.error || 'Checkout failed');
    }
  }

  return (
    <Modal onClose={onClose} title={`Checkout: ${book.title}`}>
      {loading ? (
        <div>Loading members...</div>
      ) : (
        <form onSubmit={handleCheckout}>
          <label className="block mb-3">
            <span className="text-sm text-slate-600">Select Member *</span>
            <select 
              value={selectedMember} 
              onChange={(e) => setSelectedMember(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-200 shadow-sm p-2"
            >
              <option value="">-- Select a member --</option>
              {members.map(member => (
                <option key={member._id} value={member._id}>
                  {member.name} ({member.memberId})
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="w-full mt-2 rounded-md bg-green-600 text-white px-4 py-2 text-sm font-medium hover:bg-green-700">Confirm Checkout</button>
        </form>
      )}
    </Modal>
  );
}

// --- Reusable Modal Component ---
function Modal({ children, onClose, title }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="flex justify-between items-center p-4 border-b">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="text-2xl font-light leading-none hover:opacity-70">&times;</button>
        </div>
        <div className="p-4">
          {children}
        </div>
      </div>
    </div>
  );
}

// --- Reusable Input Component ---
function Input({ label, name, value, onChange, type = 'text', className = '', hideLabel = false }) {
  return (
    <label className={`block mb-3 ${className}`}>
      {!hideLabel && <span className="text-sm text-slate-600">{label}</span>}
      <input
        name={name}
        value={value}
        onChange={onChange}
        type={type}
        placeholder={hideLabel ? label : ''}
        className="mt-1 block w-full rounded-md border-gray-200 shadow-sm p-2 focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
      />
    </label>
  );
}