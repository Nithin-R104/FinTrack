import { useState, useEffect } from 'react';
import {
  UploadCloud,
  FileText,
  Receipt,
  CheckCircle2,
  AlertCircle,
  FileUp,
  Trash2,
  Clock,
  Sparkles,
} from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

const SAMPLE_CSV = `Date,Merchant,Amount,Category,Type
2026-09-18,Whole Foods Market,1850.50,Food & Dining,expense
2026-09-20,Apple Store Subscription,299.00,Entertainment,expense
2026-09-22,Shell Fuel Station,1450.00,Transport,expense
2026-09-25,Direct Deposit Dividend,4500.00,Investments,income`;

export default function Upload() {
  const { user } = useAuth();
  const [uploadType, setUploadType] = useState('Bank Statement');
  const [selectedFile, setSelectedFile] = useState(null);
  const [csvPasteText, setCsvPasteText] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [successResult, setSuccessResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  async function loadHistory() {
    try {
      setLoadingHistory(true);
      const data = await api.getUploadHistory(user?.id || 1);
      setHistory(data);
    } catch (err) {
      console.warn('Failed to load history:', err);
    } finally {
      setLoadingHistory(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, [user]);

  function handleFileDrop(e) {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
      setErrorMsg('');
      setSuccessResult(null);
    }
  }

  function handleFileSelect(e) {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setErrorMsg('');
      setSuccessResult(null);
    }
  }

  function loadSampleCsv() {
    setCsvPasteText(SAMPLE_CSV);
    setShowPasteBox(true);
    setSelectedFile(null);
    setErrorMsg('');
  }

  async function handleProcessUpload(e) {
    e.preventDefault();
    if (!selectedFile && !csvPasteText.trim()) {
      setErrorMsg('Please select a file or paste statement text to process.');
      return;
    }

    try {
      setUploading(true);
      setErrorMsg('');
      setSuccessResult(null);

      const formData = new FormData();
      formData.append('user_id', user?.id || 1);
      formData.append('uploadType', uploadType);

      if (selectedFile) {
        formData.append('file', selectedFile);
        formData.append('fileName', selectedFile.name);
      } else {
        formData.append('csvContent', csvPasteText);
        formData.append('fileName', 'pasted_statement.csv');
      }

      const response = await api.uploadStatement(formData);
      setSuccessResult(response);
      setSelectedFile(null);
      setCsvPasteText('');
      setShowPasteBox(false);
      loadHistory();
    } catch (err) {
      console.error('Upload error:', err);
      setErrorMsg('Upload processing failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <Layout
      pageTitle="Statement & Receipt Ingestion"
      pageSubtitle="Automated OCR and CSV parsing directly into your verified financial ledger."
    >
      {/* Type Selector Tabs */}
      <div className="upload-type-bar">
        <button
          className={`upload-tab-btn ${uploadType === 'Bank Statement' ? 'active' : ''}`}
          onClick={() => {
            setUploadType('Bank Statement');
            setErrorMsg('');
          }}
        >
          <FileText size={18} />
          <div className="tab-text">
            <strong>Bank Statement Import</strong>
            <small>CSV, PDF or Excel files</small>
          </div>
        </button>

        <button
          className={`upload-tab-btn ${uploadType === 'Receipt' ? 'active' : ''}`}
          onClick={() => {
            setUploadType('Receipt');
            setErrorMsg('');
          }}
        >
          <Receipt size={18} />
          <div className="tab-text">
            <strong>Receipt Extraction</strong>
            <small>JPG, PNG or PDF receipts</small>
          </div>
        </button>
      </div>

      {/* Main Upload Zone */}
      <div className="card upload-main-card">
        <form onSubmit={handleProcessUpload}>
          <div
            className="drop-zone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleFileDrop}
          >
            <div className="drop-icon-circle">
              <UploadCloud size={32} />
            </div>
            <h3>Upload {uploadType}</h3>
            <p>
              Drag and drop your document here, or click to browse files from your computer.
            </p>
            <span className="file-constraints">
              Supported: {uploadType === 'Bank Statement' ? '.csv, .pdf, .xlsx' : '.jpg, .png, .pdf'} • Up to 10MB
            </span>

            <label className="btn btn-secondary file-picker-label">
              <span>Choose Document</span>
              <input
                type="file"
                className="hidden-file-input"
                accept={uploadType === 'Bank Statement' ? '.csv,.pdf,.xlsx,.txt' : '.jpg,.jpeg,.png,.pdf'}
                onChange={handleFileSelect}
              />
            </label>
          </div>

          {/* Selected File Feedback */}
          {selectedFile && (
            <div className="selected-file-banner">
              <div className="file-badge-icon">
                <FileText size={18} />
              </div>
              <div className="file-details">
                <strong>{selectedFile.name}</strong>
                <span>{(selectedFile.size / 1024).toFixed(1)} KB • Ready for extraction</span>
              </div>
              <button
                type="button"
                className="remove-file-btn"
                onClick={() => setSelectedFile(null)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}

          {/* Quick Helper Tools */}
          <div className="upload-helpers-row">
            <button
              type="button"
              className="btn-text-tool"
              onClick={loadSampleCsv}
            >
              <Sparkles size={14} />
              <span>Use Test Statement CSV</span>
            </button>

            <button
              type="button"
              className="btn-text-tool"
              onClick={() => setShowPasteBox(!showPasteBox)}
            >
              <span>{showPasteBox ? 'Hide Text Area' : 'Or Paste CSV Text Manually'}</span>
            </button>
          </div>

          {/* Manual Text Paste Area */}
          {showPasteBox && (
            <div className="paste-box-container">
              <label>CSV Text Data (Date, Merchant, Amount, Category, Type)</label>
              <textarea
                rows={5}
                value={csvPasteText}
                onChange={(e) => setCsvPasteText(e.target.value)}
                placeholder="Date,Merchant,Amount,Category,Type&#10;2026-09-18,Starbucks,350.00,Food & Dining,expense"
              />
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="banner-alert danger">
              <AlertCircle size={17} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Success Message */}
          {successResult && (
            <div className="banner-alert success">
              <CheckCircle2 size={17} />
              <div>
                <strong>{successResult.message}</strong>
                <p>
                  Successfully extracted and committed {successResult.importedCount} transaction(s) into your primary ledger!
                </p>
              </div>
            </div>
          )}

          <div className="upload-submit-actions">
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={uploading || (!selectedFile && !csvPasteText.trim())}
            >
              <FileUp size={18} />
              <span>{uploading ? 'Parsing & Committing to Database...' : 'Process Document Now'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Upload History Section */}
      <div className="card table-card mt-6">
        <div className="card-header">
          <div>
            <h3>Ingestion & Statement History</h3>
            <p>Chronological audit log of all processed statements</p>
          </div>
          <button className="btn-link" onClick={loadHistory}>
            Refresh Log
          </button>
        </div>

        <div className="table-responsive">
          <table className="fintrack-table">
            <thead>
              <tr>
                <th>Upload Date</th>
                <th>Source File / Name</th>
                <th>Status</th>
                <th>Imported Items</th>
              </tr>
            </thead>
            <tbody>
              {loadingHistory ? (
                <tr>
                  <td colSpan={4} className="text-center py-5">
                    Loading ingestion log...
                  </td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan={4} className="empty-table-cell">
                    No statements uploaded yet. Try uploading a CSV or clicking "Use Test Statement CSV" above!
                  </td>
                </tr>
              ) : (
                history.map((stmt) => {
                  const dateStr = stmt.upload_date
                    ? new Date(stmt.upload_date).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Recent';
                  return (
                    <tr key={stmt.id}>
                      <td className="date-cell">
                        <Clock size={14} className="text-muted" />
                        <span>{dateStr}</span>
                      </td>
                      <td>
                        <strong>{stmt.file_path || 'Statement_Data.csv'}</strong>
                      </td>
                      <td>
                        <span className="pill pill-success">
                          <CheckCircle2 size={13} /> {stmt.parse_status || 'Processed'}
                        </span>
                      </td>
                      <td>
                        <strong>{stmt.transaction_count || 1} transactions</strong>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}