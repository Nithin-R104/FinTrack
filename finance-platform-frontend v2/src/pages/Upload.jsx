import '../App.css'
import { useState } from 'react'

function Upload() {
  const [file, setFile] = useState(null)
  const [uploadType, setUploadType] = useState('Bank Statement')
  const [processing, setProcessing] = useState(false)

  const [uploads, setUploads] = useState([
    {
      id: 1,
      name: 'September_Bank_Statement.pdf',
      type: 'Bank Statement',
      date: '14 Sep 2026',
      status: 'Processed'
    },
    {
      id: 2,
      name: 'Swiggy_Receipt.jpg',
      type: 'Receipt',
      date: '12 Sep 2026',
      status: 'Processed'
    }
  ])

  function handleFileChange(e) {
    const selectedFile = e.target.files[0]

    if (selectedFile) {
      setFile(selectedFile)
    }
  }

  function handleUpload() {
    if (!file || processing) {
      return
    }

    const newUpload = {
      id: Date.now(),
      name: file.name,
      type: uploadType,
      date: '15 Sep 2026',
      status: 'Processing'
    }

    setUploads([newUpload, ...uploads])
    setFile(null)
    setProcessing(true)

    setTimeout(() => {
      setUploads(currentUploads =>
        currentUploads.map(upload =>
          upload.id === newUpload.id
            ? { ...upload, status: 'Processed' }
            : upload
        )
      )

      setProcessing(false)
    }, 5000)
  }

  function removeFile() {
    setFile(null)
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Upload</h1>
          <p>Upload statements and receipts for automatic processing.</p>
        </div>
      </div>

      <div className="upload-type-selector">
        <button
          className={
            uploadType === 'Bank Statement'
              ? 'upload-type active'
              : 'upload-type'
          }
          onClick={() => setUploadType('Bank Statement')}
        >
          <span>🏦</span>

          <div>
            <strong>Bank Statement</strong>
            <small>PDF, CSV or Excel</small>
          </div>
        </button>

        <button
          className={
            uploadType === 'Receipt'
              ? 'upload-type active'
              : 'upload-type'
          }
          onClick={() => setUploadType('Receipt')}
        >
          <span>🧾</span>

          <div>
            <strong>Receipt</strong>
            <small>JPG, PNG or PDF</small>
          </div>
        </button>
      </div>

      <div className="upload-card">
        <div className="upload-icon">
          ↑
        </div>

        <h2>Upload {uploadType}</h2>

        <p>
          Select a file and our system will automatically
          extract and categorize the financial information.
        </p>

        <label className="upload-area">
          <input
            type="file"
            onChange={handleFileChange}
            accept={
              uploadType === 'Bank Statement'
                ? '.pdf,.csv,.xlsx,.xls'
                : '.jpg,.jpeg,.png,.pdf'
            }
          />

          <span>Choose File</span>

          <small>
            or drag and drop your file here
          </small>
        </label>

        {file && (
          <div className="selected-file">
            <div className="file-icon">
              📄
            </div>

            <div className="file-info">
              <strong>{file.name}</strong>

              <span>
                {(file.size / 1024 / 1024).toFixed(2)} MB
              </span>
            </div>

            <button
              className="remove-file"
              onClick={removeFile}
            >
              ×
            </button>
          </div>
        )}

        <button
          className="primary-btn upload-btn"
          onClick={handleUpload}
          disabled={!file || processing}
        >
          {processing
            ? 'Processing...'
            : 'Upload & Process'}
        </button>
      </div>

      <div className="upload-info">
        <div>
          <span>🤖</span>

          <div>
            <strong>Automatic Processing</strong>

            <p>
              AI will extract transaction details and
              categorize your expenses automatically.
            </p>
          </div>
        </div>

        <div>
          <span>🔍</span>

          <div>
            <strong>Receipt OCR</strong>

            <p>
              Receipt images can be scanned to extract
              merchant, amount and date information.
            </p>
          </div>
        </div>

        <div>
          <span>📊</span>

          <div>
            <strong>Instant Analytics</strong>

            <p>
              Processed transactions automatically appear
              in your financial dashboard.
            </p>
          </div>
        </div>
      </div>

      <div className="uploads-history">
        <div className="history-header">
          <h3>Recent Uploads</h3>

          <p>Your recently uploaded files</p>
        </div>

        {uploads.map(upload => (
          <div
            className="upload-history-item"
            key={upload.id}
          >
            <div className="history-file-icon">
              {upload.type === 'Receipt'
                ? '🧾'
                : '📄'}
            </div>

            <div className="history-file-info">
              <strong>{upload.name}</strong>

              <span>
                {upload.type} • {upload.date}
              </span>
            </div>

            <span
              className={
                upload.status === 'Processed'
                  ? 'status-processed'
                  : 'status-processing'
              }
            >
              {upload.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default Upload