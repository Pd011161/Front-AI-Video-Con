<template>
  <div class="container">
    <header class="header">
      <h1>🎙️ Speech-to-Text Form Filling</h1>
      <p>Real-time transcription with AI-powered workplace accident report form filling</p>
    </header>

    <div class="main-grid">
      <!-- Transcript Section -->
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">
            <span>📝</span>
            Transcript
          </h2>
          <div :class="['status-badge', statusClass]">
            <span class="status-dot"></span>
            {{ statusText }}
          </div>
        </div>

        <div class="control-panel">
          
          <div class="language-selector" style="margin-right: 1rem;">
            <select v-model="selectedLanguage" :disabled="isRecording" class="form-select">
              <option value="th-TH">🇹🇭 Thai</option>
              <option value="vi-VN">🇻🇳 Vietnamese</option>
              <option value="lo-LA">🇱🇦 Lao</option>
              <option value="my-MM">🇲🇲 Myanmar</option>
            </select>
          </div>

          <button
            v-if="!isRecording"
            @click="startRecording"
            class="btn btn-primary"
            :disabled="!isConnected"
          >
            <span>📹</span>
            Start
          </button>
          <button
            v-else
            @click="stopRecording"
            class="btn btn-danger"
          >
            <span>⏹️</span>
            Stop
          </button>
          <button
            @click="resetForm"
            class="btn btn-secondary"
            :disabled="!isConnected || isRecording"
          >
            <span>🔄</span>
            Reset
          </button>
        </div>

        <!-- Webcam Display -->
        <div class="webcam-container" v-show="isRecording || videoStream">
          <video ref="videoElement" autoplay playsinline muted></video>
          <div class="recording-indicator" v-if="isRecording">
            <div class="red-dot"></div>
            REC
          </div>
        </div>

        <div class="transcript-container">
          <div v-if="transcripts.length === 0" class="empty-state">
            <div class="empty-state-icon">🎙️</div>
            <p>Click "Start Camera & Recording" to begin</p>
          </div>
          <div
            v-for="(item, index) in transcripts"
            :key="index"
            :class="['transcript-item', { interim: !item.isFinal }]"
          >
            <p class="transcript-text">{{ item.text }}</p>
          </div>
        </div>

        <div class="stats">
          <div class="stat-item">
            <div class="stat-value">{{ transcripts.length }}</div>
            <div class="stat-label">Sentences</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ batchCount }}</div>
            <div class="stat-label">Batches Processed</div>
          </div>
        </div>
        
        <div class="download-section" v-if="downloadUrl || isUploading">
            <a
              v-if="downloadUrl"
              :href="config.public.backendUrl + downloadUrl"
              class="btn btn-success btn-block"
              target="_blank"
              download
            >
              <span>💾</span> Download Video (MP4)
            </a>
            <div v-if="isUploading" class="processing-video">
              <span class="spinner"></span> Converting Video...
            </div>
        </div>
      </div>

      <!-- Form Section -->
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">
            <span>📋</span>
            Workplace Accident Report
          </h2>
          <div class="status-badge" style="background: rgba(99, 102, 241, 0.2); color: var(--primary);">
            <span>{{ filledFieldsCount }}/{{ totalFields }}</span>
            Fields Filled
          </div>
        </div>

        <div class="form-grid">
          <div :class="['form-field', { filled: formData.start_work_date, updated: isFieldUpdated('start_work_date') }]">
            <label class="form-label">วันที่เริ่มทำงาน</label>
            <div :class="['form-value', { empty: !formData.start_work_date }]">
              {{ formData.start_work_date || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.position, updated: isFieldUpdated('position') }]">
            <label class="form-label">ตำแหน่งหน้าที่</label>
            <div :class="['form-value', { empty: !formData.position }]">
              {{ formData.position || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.work_start_time, updated: isFieldUpdated('work_start_time') }]">
            <label class="form-label">เวลาทำงานเริ่ม</label>
            <div :class="['form-value', { empty: !formData.work_start_time }]">
              {{ formData.work_start_time || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.work_end_time, updated: isFieldUpdated('work_end_time') }]">
            <label class="form-label">เวลาทำงานเลิก</label>
            <div :class="['form-value', { empty: !formData.work_end_time }]">
              {{ formData.work_end_time || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.work_days_per_week, updated: isFieldUpdated('work_days_per_week') }]">
            <label class="form-label">ทำงานสัปดาห์ละกี่วัน</label>
            <div :class="['form-value', { empty: !formData.work_days_per_week }]">
              {{ formData.work_days_per_week || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.salary_type, updated: isFieldUpdated('salary_type') }]">
            <label class="form-label">ประเภทค่าจ้าง</label>
            <div :class="['form-value', { empty: !formData.salary_type }]">
              {{ formData.salary_type || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.salary_amount, updated: isFieldUpdated('salary_amount') }]">
            <label class="form-label">จำนวนค่าจ้าง (บาท)</label>
            <div :class="['form-value', { empty: !formData.salary_amount }]">
              {{ formData.salary_amount || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.other_income, updated: isFieldUpdated('other_income') }]">
            <label class="form-label">รายได้อื่น</label>
            <div :class="['form-value', { empty: !formData.other_income }]">
              {{ formData.other_income || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.accident_location?.place, updated: isFieldUpdated('accident_location.place') }]">
            <label class="form-label">สถานที่เกิดอุบัติเหตุ</label>
            <div :class="['form-value', { empty: !formData.accident_location?.place }]">
              {{ formData.accident_location?.place || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.accident_location?.subdistrict, updated: isFieldUpdated('accident_location.subdistrict') }]">
            <label class="form-label">ตำบล/แขวง</label>
            <div :class="['form-value', { empty: !formData.accident_location?.subdistrict }]">
              {{ formData.accident_location?.subdistrict || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.accident_location?.district, updated: isFieldUpdated('accident_location.district') }]">
            <label class="form-label">อำเภอ/เขต</label>
            <div :class="['form-value', { empty: !formData.accident_location?.district }]">
              {{ formData.accident_location?.district || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.accident_location?.province, updated: isFieldUpdated('accident_location.province') }]">
            <label class="form-label">จังหวัด</label>
            <div :class="['form-value', { empty: !formData.accident_location?.province }]">
              {{ formData.accident_location?.province || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.accident_date, updated: isFieldUpdated('accident_date') }]">
            <label class="form-label">วันที่ประสบอันตราย</label>
            <div :class="['form-value', { empty: !formData.accident_date }]">
              {{ formData.accident_date || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.accident_time, updated: isFieldUpdated('accident_time') }]">
            <label class="form-label">เวลาที่ประสบอันตราย</label>
            <div :class="['form-value', { empty: !formData.accident_time }]">
              {{ formData.accident_time || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.cause, updated: isFieldUpdated('cause') }]">
            <label class="form-label">สาเหตุที่ประสบอันตราย</label>
            <div :class="['form-value', { empty: !formData.cause }]">
              {{ formData.cause || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.injury_result, updated: isFieldUpdated('injury_result') }]">
            <label class="form-label">ผลของการประสบอันตราย</label>
            <div :class="['form-value', { empty: !formData.injury_result }]">
              {{ formData.injury_result || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.witness, updated: isFieldUpdated('witness') }]">
            <label class="form-label">ชื่อและที่อยู่ของพยาน</label>
            <div :class="['form-value', { empty: !formData.witness }]">
              {{ formData.witness || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.hospital, updated: isFieldUpdated('hospital') }]">
            <label class="form-label">โรงพยาบาลที่ระบุในบัตร</label>
            <div :class="['form-value', { empty: !formData.hospital }]">
              {{ formData.hospital || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.medical_center, updated: isFieldUpdated('medical_center') }]">
            <label class="form-label">สถานพยาบาลที่เข้ารับการรักษา</label>
            <div :class="['form-value', { empty: !formData.medical_center }]">
              {{ formData.medical_center || 'ยังไม่ได้กรอก' }}
            </div>
          </div>

          <div :class="['form-field', { filled: formData.patient_id, updated: isFieldUpdated('patient_id') }]">
            <label class="form-label">เลขที่บัตรประจำตัวผู้ป่วย</label>
            <div :class="['form-value', { empty: !formData.patient_id }]">
              {{ formData.patient_id || 'ยังไม่ได้กรอก' }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'

const config = useRuntimeConfig()

// ----------------------
// WebSocket
// ----------------------
let ws: WebSocket | null = null

const isConnected = ref(false)
const isRecording = ref(false)
const isProcessing = ref(false)
const isUploading = ref(false)
const downloadUrl = ref('')

const transcripts = ref<Array<{ text: string; isFinal: boolean }>>([])
const batchCount = ref(0)
const updatedFields = ref<string[]>([])
const selectedLanguage = ref('th-TH')

let connectionId = ref<string>('')

// ----------------------
// Video (local recording for upload)
// ----------------------
let videoRecorder: MediaRecorder | null = null
let videoChunks: Blob[] = []
let videoStream: MediaStream | null = null
const videoElement = ref<HTMLVideoElement | null>(null)

// ----------------------
// Audio streaming to backend (PCM s16le)
// ----------------------
let audioContext: AudioContext | null = null
let mediaStreamSource: MediaStreamAudioSourceNode | null = null
let processor: ScriptProcessorNode | null = null

const audioSampleRate = ref<number>(48000)
const audioChannels = ref<number>(1)

// buffer for making stable chunk sizes
let pcmBufferQueue = new Uint8Array(0)

// ----------------------
// Form Data
// ----------------------
const formData = ref({
  start_work_date: '',
  position: '',
  work_start_time: '',
  work_end_time: '',
  work_days_per_week: '',
  salary_type: '',
  salary_amount: '',
  other_income: '',
  accident_location: {
    place: '',
    subdistrict: '',
    district: '',
    province: ''
  },
  accident_date: '',
  accident_time: '',
  employer_known_date: '',
  stop_work_date: '',
  return_work_date: '',
  cause: '',
  injury_result: '',
  witness: '',
  hospital: '',
  medical_center: '',
  patient_id: ''
})

// ----------------------
// UI computed
// ----------------------
const statusClass = computed(() => {
  if (isRecording.value) return 'recording'
  if (isProcessing.value) return 'processing'
  if (isConnected.value) return 'connected'
  return ''
})

const statusText = computed(() => {
  if (isRecording.value) return 'Recording'
  if (isProcessing.value) return 'Processing'
  if (isConnected.value) return 'Connected'
  return 'Disconnected'
})

const totalFields = 20
const filledFieldsCount = computed(() => {
  let count = 0
  Object.entries(formData.value).forEach(([key, value]) => {
    if (key === 'accident_location' && typeof value === 'object') {
      Object.values(value as any).forEach(v => { if (v) count++ })
    } else if (value) {
      count++
    }
  })
  return count
})

const isFieldUpdated = (fieldName: string) => updatedFields.value.includes(fieldName)

// ----------------------
// WS connect/disconnect
// ----------------------
const disconnectWebSocket = () => {
  if (ws) {
    try { ws.close() } catch {}
    ws = null
  }
  isConnected.value = false
  connectionId.value = ''
}

const connectWebSocket = (opts?: { sr?: number; ch?: number }) => {
  disconnectWebSocket()

  const sr = opts?.sr ?? audioSampleRate.value ?? 48000
  const ch = opts?.ch ?? audioChannels.value ?? 1
  const lang = selectedLanguage.value

  // IMPORTANT: backend supports sr, ch, trackID, participant as query params
  const wsBase = config.public.backendUrl.replace('http', 'ws')
  const wsUrl = `${wsBase}/ws/transcribe?language=${encodeURIComponent(lang)}&sr=${sr}&ch=${ch}`

  ws = new WebSocket(wsUrl)
  ws.binaryType = 'arraybuffer'

  ws.onopen = () => {
    console.log('[WS] connected', wsUrl)
    isConnected.value = true
  }

  ws.onmessage = (event) => {
    const message = JSON.parse(event.data)
    handleWebSocketMessage(message)
  }

  ws.onerror = (error) => {
    console.error('[WS] error:', error)
  }

  ws.onclose = () => {
    console.log('[WS] disconnected')
    isConnected.value = false
    connectionId.value = ''
  }
}

watch(selectedLanguage, (newLang, oldLang) => {
  if (newLang !== oldLang && !isRecording.value) {
    console.log(`Language changed to ${newLang}, reconnecting...`)
    connectWebSocket()
  }
})

// ----------------------
// WS message handlers
// ----------------------
const handleWebSocketMessage = (message: any) => {
  switch (message.type) {
    case 'transcript':
      handleTranscript(message.data)
      break
    case 'form_update':
      handleFormUpdate(message.data)
      break
    case 'status':
      // backend sends: { status, message }
      console.log('[STATUS]', message.data?.status, message.data?.message)

      // optional: capture connection_id from "Connected: xxx"
      if (message.data?.status === 'connected' && typeof message.data?.message === 'string') {
        const m = message.data.message.match(/Connected:\s+([^\s]+)/)
        if (m?.[1]) connectionId.value = m[1]
      }

      if (message.data?.status === 'processing') {
        isProcessing.value = true
        setTimeout(() => (isProcessing.value = false), 1000)
      }
      break
    case 'error':
      console.error('[WS] error:', message.data?.error)
      break
  }
}

const handleTranscript = (data: any) => {
  // backend sends TranscriptMessage: { text, is_final, sentence_count }
  if (data?.is_final) {
    transcripts.value.push({ text: data.text, isFinal: true })
    setTimeout(() => {
      const container = document.querySelector('.transcript-container') as HTMLElement | null
      if (container) container.scrollTop = container.scrollHeight
    }, 50)
  }
}

const handleFormUpdate = (data: any) => {
  formData.value = data.form_data
  updatedFields.value = data.updated_fields || []
  batchCount.value = data.batch_number || 0

  setTimeout(() => {
    updatedFields.value = []
  }, 1500)
}

// ----------------------
// PCM helpers
// ----------------------
function floatTo16BitPCM(input: Float32Array): Int16Array {
  const output = new Int16Array(input.length)
  for (let i = 0; i < input.length; i++) {
    let s = Math.max(-1, Math.min(1, input[i]))
    output[i] = s < 0 ? s * 0x8000 : s * 0x7fff
  }
  return output
}

function concatUint8(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length)
  out.set(a, 0)
  out.set(b, a.length)
  return out
}

// send stable frame bytes (optional, backend will re-chunk anyway)
// 20ms frameBytes = sr * 0.02 * ch * 2
function getFrameBytes(sr: number, ch: number) {
  return Math.floor(sr * 0.02 * ch * 2)
}

// ----------------------
// Start / Stop
// ----------------------
const startRecording = async () => {
  try {
    // 1) get cam+mic
    videoStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    })

    // 2) attach to video element
    if (videoElement.value) {
      videoElement.value.srcObject = videoStream
    }

    // 3) setup AudioContext for PCM streaming
    // Try request 48000; browser may pick device rate anyway.
    const AC = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext
    audioContext = new AC({ sampleRate: 48000 } as any)

    audioSampleRate.value = audioContext.sampleRate
    audioChannels.value = 1 // we will use mono

    // IMPORTANT: reconnect WS with correct sr/ch before sending PCM
    connectWebSocket({ sr: audioSampleRate.value, ch: audioChannels.value })

    // wait a moment for ws open (avoid first chunks lost)
    await new Promise<void>((resolve) => {
      const t0 = Date.now()
      const tick = () => {
        if (ws && ws.readyState === WebSocket.OPEN) return resolve()
        if (Date.now() - t0 > 3000) return resolve()
        setTimeout(tick, 50)
      }
      tick()
    })

    const audioTrack = videoStream.getAudioTracks()[0]
    const audioStreamOnly = new MediaStream([audioTrack])

    mediaStreamSource = audioContext.createMediaStreamSource(audioStreamOnly)

    // ScriptProcessor is deprecated but still works widely; simplest to integrate.
    // bufferSize 4096 is fine; we'll chunk to ~20ms before sending.
    processor = audioContext.createScriptProcessor(4096, 1, 1)
    mediaStreamSource.connect(processor)
    processor.connect(audioContext.destination) // required in some browsers to keep processing running

    pcmBufferQueue = new Uint8Array(0)

    processor.onaudioprocess = (e: AudioProcessingEvent) => {
      if (!ws || ws.readyState !== WebSocket.OPEN) return
      if (!isRecording.value) return

      // mono channel
      const input = e.inputBuffer.getChannelData(0)
      const pcm16 = floatTo16BitPCM(input)

      // Int16Array -> Uint8Array (little-endian)
      const u8 = new Uint8Array(pcm16.buffer)

      // accumulate then send in ~20ms frames (optional but good)
      pcmBufferQueue = concatUint8(pcmBufferQueue, u8)

      const frameBytes = getFrameBytes(audioSampleRate.value, audioChannels.value)

      while (pcmBufferQueue.length >= frameBytes) {
        const chunk = pcmBufferQueue.slice(0, frameBytes)
        pcmBufferQueue = pcmBufferQueue.slice(frameBytes)
        ws.send(chunk.buffer) // send ArrayBuffer (raw PCM s16le)
      }
    }

    // 4) start local video recording for upload (same as your original)
    videoChunks = []
    const audioTracks = videoStream.getAudioTracks()
    const videoTracks = videoStream.getVideoTracks()
    const combinedStream = new MediaStream([...videoTracks, ...audioTracks])

    const options = { mimeType: 'video/webm;codecs=vp8,opus' }
    if (MediaRecorder.isTypeSupported(options.mimeType)) {
      try {
        videoRecorder = new MediaRecorder(combinedStream, options)
      } catch {
        videoRecorder = new MediaRecorder(combinedStream)
      }
    } else {
      videoRecorder = new MediaRecorder(combinedStream)
    }

    videoRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) videoChunks.push(e.data)
    }

    videoRecorder.start()

    isRecording.value = true
    downloadUrl.value = ''
  } catch (error: any) {
    console.error('Error starting recording:', error)
    alert(
      `ไม่สามารถเข้าถึงกล้องหรือไมโครโฟนได้: ${error?.name || 'Unknown error'}\n${error?.message || ''}\nกรุณาตรวจสอบการอนุญาตการเข้าถึงใน Browser Settings`
    )
  }
}

const stopRecording = () => {
  // stop audio processing
  isRecording.value = false

  // send stop control to backend (so backend flush + usage report)
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'stop' }))
  }

  // close audio nodes
  try {
    if (processor) {
      processor.disconnect()
      processor.onaudioprocess = null
      processor = null
    }
    if (mediaStreamSource) {
      mediaStreamSource.disconnect()
      mediaStreamSource = null
    }
    if (audioContext) {
      audioContext.close()
      audioContext = null
    }
  } catch {}

  // stop local video recorder & upload
  if (videoRecorder && videoRecorder.state !== 'inactive') {
    const vr = videoRecorder
    vr.onstop = async () => {
      const blob = new Blob(videoChunks, { type: 'video/webm' })
      uploadVideo(blob)
    }
    vr.stop()
  }

  // stop tracks
  if (videoStream) {
    videoStream.getTracks().forEach(track => track.stop())
    videoStream = null
  }

  if (videoElement.value) {
    videoElement.value.srcObject = null
  }
}

const uploadVideo = async (blob: Blob) => {
  console.log('Uploading video, blob size:', blob.size, 'chunks:', videoChunks.length)
  if (blob.size === 0) {
    alert('Recorded video is empty')
    return
  }

  isUploading.value = true
  const fd = new FormData()
  fd.append('file', blob, 'recording.webm')

  try {
    const url = config.public.backendUrl + '/upload-video'
    const response = await fetch(url, { method: 'POST', body: fd })
    if (!response.ok) throw new Error(`Server returned ${response.status} ${response.statusText}`)
    const result = await response.json()
    if (result.download_url) downloadUrl.value = result.download_url
  } catch (e: any) {
    console.error('Upload failed', e)
    alert(`Failed to process video: ${e.message}`)
  } finally {
    isUploading.value = false
  }
}

const resetForm = () => {
  if (confirm('คุณต้องการรีเซ็ตข้อมูลฟอร์มใช่หรือไม่?')) {
    transcripts.value = []
    batchCount.value = 0
    formData.value = {
      start_work_date: '',
      position: '',
      work_start_time: '',
      work_end_time: '',
      work_days_per_week: '',
      salary_type: '',
      salary_amount: '',
      other_income: '',
      accident_location: { place: '', subdistrict: '', district: '', province: '' },
      accident_date: '',
      accident_time: '',
      employer_known_date: '',
      stop_work_date: '',
      return_work_date: '',
      cause: '',
      injury_result: '',
      witness: '',
      hospital: '',
      medical_center: '',
      patient_id: ''
    }

    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'reset' }))
    }
  }
}

// ----------------------
// lifecycle
// ----------------------
onMounted(() => {
  connectWebSocket()
})

onUnmounted(() => {
  try {
    if (isRecording.value) stopRecording()
  } catch {}
  disconnectWebSocket()
})
</script>


<style scoped>
.webcam-container {
  width: 100%;
  aspect-ratio: 16/9;
  background: black;
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 1.5rem;
  position: relative;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
}

video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scaleX(-1); /* Mirror effect */
}

.recording-indicator {
  position: absolute;
  top: 1rem;
  right: 1rem;
  background: rgba(0, 0, 0, 0.6);
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 20px;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
  font-size: 0.875rem;
  backdrop-filter: blur(4px);
}

.red-dot {
  width: 10px;
  height: 10px;
  background-color: #ef4444;
  border-radius: 50%;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.2); opacity: 0.8; }
  100% { transform: scale(1); opacity: 1; }
}
</style>

.download-section {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.btn-block {
  display: flex !important;
  width: 100%;
  justify-content: center;
  text-decoration: none;
}

.btn-success {
    background: #10b981;
    color: white;
}
.btn-success:hover {
    background: #059669;
}

.processing-video {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  color: #94a3b8;
  font-size: 0.875rem;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.1);
  border-left-color: var(--primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
