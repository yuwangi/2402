<script setup>
import { ref, onMounted, computed } from 'vue';
import axios from 'axios';
import { 
  Upload, 
  File, 
  Image as ImageIcon, 
  Video, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  FolderOpen,
  Loader2,
  Trash2,
  ChevronRight,
  Eye
} from 'lucide-vue-next';

// State
const files = ref([]);
const uploading = ref(false);
const showNotification = ref(false);
const notificationMessage = ref('');
const notificationType = ref('success'); // success or error
const uploadProgress = ref(0);
const uploadedCount = ref(0);
const totalToUpload = ref(0);
const showDeleteConfirm = ref(false);
const fileToDelete = ref(null);
const history = ref([]);
const previewItem = ref(null);

// Form validation
const formErrors = ref({});

// API Base
const api = axios.create({
  baseURL: import.meta.env.DEV ? '' : 'http://localhost:8402'
});

// Notifications
const notify = (msg, type = 'success') => {
  notificationMessage.value = msg;
  notificationType.value = type;
  showNotification.value = true;
  setTimeout(() => {
    showNotification.value = false;
  }, 3000);
};

const isElectron = computed(() => !!window.electronAPI);

// File Selection Logic
const fileInput = ref(null);
const isDragging = ref(false);

const handleFileSelect = () => {
  fileInput.value.click();
};

const onFileChange = (e) => {
  const selectedFiles = Array.from(e.target.files);
  addFiles(selectedFiles);
  // Reset input
  e.target.value = '';
};

const handleDragOver = (e) => {
  isDragging.value = true;
};

const handleDragLeave = (e) => {
  isDragging.value = false;
};

const handleDrop = (e) => {
  isDragging.value = false;
  const droppedFiles = Array.from(e.dataTransfer.files);
  addFiles(droppedFiles);
};





const addFiles = (selectedFiles) => {
  if (selectedFiles.length === 0) return;

  const validFiles = selectedFiles.filter(file => 
    file.type.startsWith('image/') || file.type.startsWith('video/')
  ).map(file => ({
    file,
    id: Math.random().toString(36).substr(2, 9),
    name: file.name,
    type: file.type,
    size: (file.size / 1024 / 1024).toFixed(2) + ' MB',
    preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
    progress: 0,
    status: 'pending'
  }));

  if (validFiles.length === 0 && selectedFiles.length > 0) {
    notify('未发现有效的图片或视频文件', 'error');
    return;
  }

  if (validFiles.length < selectedFiles.length) {
    notify(`已自动过滤不支持的文件。共添加 ${validFiles.length} 个媒体文件。`, 'success');
  } else {
    const msg = selectedFiles.length > 1 ? `成功批量添加 ${validFiles.length} 个文件` : `成功添加 ${validFiles.length} 个文件`;
    notify(msg);
  }

  files.value = [...files.value, ...validFiles];
};

const removeFile = (id) => {
  files.value = files.value.filter(f => f.id !== id);
};

// Form Validation
const validate = () => {
  formErrors.value = {};
  if (files.value.length === 0) {
    formErrors.value.files = '请先平衡选择要上传的文件';
    return false;
  }
  return true;
};

// Upload Logic
const startUpload = async () => {
  if (!validate()) {
    notify('请检查表单输入', 'error');
    return;
  }

  uploading.value = true;
  totalToUpload.value = files.value.filter(f => f.status !== 'success').length;
  uploadedCount.value = 0;
  
  for (const item of files.value) {
    if (item.status === 'success') continue;
    
    item.status = 'uploading';
    const formData = new FormData();
    
    formData.append('file', item.file);

    try {
      await api.post('/api/upload', formData, {
        onUploadProgress: (progressEvent) => {
          item.progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          calculateTotalProgress();
        }
      });
      item.status = 'success';
      item.progress = 100;
      uploadedCount.value++;
    } catch (err) {
      item.status = 'error';
      notify(`文件 ${item.name} 上传失败`, 'error');
    }
  }

  uploading.value = false;
  if (uploadedCount.value === totalToUpload.value) {
    notify('所有文件上传成功！');
    fetchHistory();
  }
};

const calculateTotalProgress = () => {
  const total = files.value.length * 100;
  const current = files.value.reduce((acc, f) => acc + (f.progress || 0), 0);
  uploadProgress.value = Math.round((current / total) * 100);
};

// Fetch History
const fetchHistory = async () => {
  try {
    const res = await api.get('/api/files');
    history.value = res.data.data;
  } catch (err) {
    console.error('Failed to fetch history');
  }
};

// UI Helpers
const confirmDelete = (item) => {
  fileToDelete.value = item;
  showDeleteConfirm.value = true;
};

const handleDelete = () => {
  if (fileToDelete.value) {
    removeFile(fileToDelete.value.id);
    notify('已从列表中移除');
  }
  showDeleteConfirm.value = false;
  fileToDelete.value = null;
};

const handleHistoryClick = (item) => {
  // Extract filename from path for preview URL if needed
  const filename = item.path.split(/[/\\]/).pop();
  previewItem.value = {
    name: item.filename,
    type: item.mimetype,
    size: (item.size / 1024 / 1024).toFixed(2) + ' MB',
    // Preview from backend. Assuming backend serves static files from uploads dir.
    // However, the backend doesn't seem to have a static file server configured in index.js.
    // I should probably add one to backend/src/index.js later.
    preview: `http://localhost:8402/uploads/${filename}`
  };
};

onMounted(() => {
  fetchHistory();
});
</script>

<template>
  <div class="min-h-screen p-4 md:p-8 flex flex-col items-center max-w-6xl mx-auto pt-12">
    <!-- macOS Drag Handle -->
    <div v-if="isElectron" class="fixed top-0 left-0 w-full h-10 z-[200]" style="-webkit-app-region: drag"></div>

    <!-- Header -->
    <header class="w-full mb-8 text-center">
      <h1 class="text-4xl font-bold text-slate-900 mb-2 flex items-center justify-center gap-3">
        <div class="p-2 bg-primary-500 rounded-2xl text-white shadow-lg shadow-primary-200">
          <Upload :size="32" />
        </div>
        极简上传器
      </h1>
      <p class="text-slate-500">高效、现代的本地图片与视频批量上传工具</p>
    </header>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 w-full">
      <!-- Left: Upload Section -->
      <section class="lg:col-span-2 space-y-6">
        <!-- Dropzone / Selector -->
        <div 
          @dragover.prevent="handleDragOver"
          @dragleave.prevent="handleDragLeave"
          @drop.prevent="handleDrop"
          class="border-2 border-dashed rounded-[2.5rem] p-12 text-center transition-all duration-500 relative overflow-hidden group glass shadow-sm"
          :class="isDragging ? 'border-primary-500 bg-primary-50 scale-[0.99]' : 'border-slate-200 hover:border-primary-300 hover:bg-white'"
        >
          <!-- Hidden Input -->
          <input type="file" ref="fileInput" multiple accept="image/*,video/*" class="hidden" @change="onFileChange" />
          
          <div class="space-y-6 relative z-10">
            <div 
              class="mx-auto w-24 h-24 bg-primary-100 rounded-[2.5rem] flex items-center justify-center text-primary-600 transition-all duration-500 group-hover:rotate-6 group-hover:scale-110 shadow-inner"
            >
              <ImageIcon v-if="!isDragging" :size="48" />
              <Upload v-else :size="48" class="animate-bounce" />
            </div>
            
            <div class="space-y-1">
              <p class="text-2xl font-black text-slate-800 tracking-tight">将图片或视频拖到此处</p>
              <p class="text-slate-400 font-medium">支持批量选择多个文件同时上传</p>
            </div>

            <div class="flex flex-col sm:flex-row gap-4 justify-center">
              <button 
                @click="handleFileSelect"
                class="px-10 py-4 bg-primary-500 text-white rounded-2xl font-bold shadow-xl shadow-primary-200 hover:bg-primary-600 hover:shadow-primary-300 hover:scale-105 transition-all flex items-center gap-3 active:scale-95 justify-center"
              >
                <ImageIcon :size="24" />
                选择图片/视频文件
              </button>
            </div>
          </div>

          <!-- Decorative background elements -->
          <div class="absolute -top-12 -right-12 w-48 h-48 bg-primary-100/30 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div class="absolute -bottom-12 -left-12 w-48 h-48 bg-blue-100/30 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
        </div>

        <!-- File List -->
        <div v-if="files.length > 0" class="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden flex flex-col max-h-[600px]">
          <div class="p-4 border-bottom border-slate-50 flex justify-between items-center bg-slate-50/50">
            <h3 class="font-semibold text-slate-700">待上传列表 ({{ files.length }})</h3>
            <button 
              @click="files = []" 
              class="text-sm text-red-500 hover:bg-red-50 px-3 py-1 rounded-full transition-colors flex items-center gap-1"
            >
              <Trash2 :size="14" /> 清空
            </button>
          </div>
          
          <div class="overflow-y-auto flex-1 p-4 space-y-3">
            <div 
              v-for="item in files" 
              :key="item.id"
              class="flex items-center gap-4 p-3 rounded-2xl border border-slate-50 hover:bg-slate-50 transition-colors group"
            >
              <!-- Preview -->
              <div class="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0 relative">
                <img v-if="item.preview" :src="item.preview" class="w-full h-full object-cover" />
                <div v-else class="w-full h-full flex items-center justify-center text-slate-400">
                  <Video v-if="item.type.includes('video')" :size="24" />
                  <ImageIcon v-else :size="24" />
                </div>
                <div 
                  v-if="item.status === 'success'" 
                  class="absolute top-1 right-1 bg-green-500 rounded-full p-0.5 shadow-sm z-10"
                >
                  <CheckCircle2 class="text-white" :size="12" />
                </div>
              </div>

              <!-- Info -->
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-slate-800 truncate">{{ item.name }}</p>
                <div class="flex items-center gap-3 mt-1">
                  <span class="text-xs text-slate-400">{{ item.size }}</span>
                  <div v-if="item.status === 'uploading'" class="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden max-w-[100px]">
                    <div 
                      class="h-full bg-primary-500 transition-all duration-300" 
                      :style="{ width: item.progress + '%' }"
                    ></div>
                  </div>
                  <span v-if="item.status === 'uploading'" class="text-[10px] text-primary-500 font-medium">{{ item.progress }}%</span>
                  <span v-if="item.status === 'error'" class="text-[10px] text-red-500 font-medium">失败</span>
                </div>
              </div>

              <!-- Actions -->
              <div class="flex gap-2">
                <button 
                  @click="previewItem = item"
                  class="p-2 text-slate-400 hover:text-primary-500 hover:bg-primary-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                >
                  <Eye :size="18" />
                </button>
                <button 
                  @click="confirmDelete(item)"
                  class="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                >
                  <X :size="18" />
                </button>
              </div>
            </div>
          </div>

          <!-- Footer Actions -->
          <div class="p-6 border-t border-slate-50 bg-slate-50/30">
            <div v-if="uploading" class="mb-4">
              <div class="flex justify-between text-sm mb-2">
                <span class="text-slate-600">总进度</span>
                <span class="font-medium text-primary-600">{{ uploadProgress }}%</span>
              </div>
              <div class="w-full h-3 bg-slate-200 rounded-full overflow-hidden shadow-inner">
                <div 
                  class="h-full bg-gradient-to-r from-primary-400 to-primary-600 transition-all duration-300 relative"
                  :style="{ width: uploadProgress + '%' }"
                >
                  <div class="absolute inset-0 bg-white/20 animate-pulse"></div>
                </div>
              </div>
              <p class="text-xs text-slate-400 mt-2 text-center">正在上传 ({{ uploadedCount }}/{{ totalToUpload }})</p>
            </div>

            <button 
              @click="startUpload"
              :disabled="uploading"
              class="w-full py-4 rounded-2xl font-bold text-white transition-all shadow-lg flex items-center justify-center gap-2 group overflow-hidden relative"
              :class="uploading ? 'bg-slate-300 cursor-not-allowed shadow-none' : 'bg-primary-500 hover:bg-primary-600 shadow-primary-200'"
            >
              <div class="relative z-10 flex items-center gap-2">
                <Loader2 v-if="uploading" class="animate-spin" />
                <Upload v-else :size="20" />
                {{ uploading ? '正在努力上传中...' : '立即同步至云端' }}
              </div>
              <div class="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
            </button>
          </div>
        </div>
      </section>

      <!-- Right: History & Info -->
      <section class="space-y-6">
        <div class="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          <h3 class="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <CheckCircle2 class="text-green-500" :size="20" />
            最近上传记录
          </h3>
          
          <div v-if="history.length > 0" class="space-y-4">
            <div 
              v-for="item in history.slice(0, 5)" 
              :key="item.id"
              @click="handleHistoryClick(item)"
              class="flex items-center gap-3 p-2 rounded-xl border border-transparent hover:border-slate-50 hover:bg-slate-50/50 transition-all cursor-pointer group"
            >
              <div class="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:text-primary-500 transition-colors">
                <ImageIcon v-if="item.mimetype.includes('image')" :size="18" />
                <Video v-else :size="18" />
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-xs font-medium text-slate-700 truncate group-hover:text-primary-700 transition-colors">{{ item.filename }}</p>
                <p class="text-[10px] text-slate-400 mt-0.5">{{ new Date(item.createdAt).toLocaleString() }}</p>
              </div>
              <ChevronRight class="text-slate-300 group-hover:text-primary-400 transform group-hover:translate-x-1 transition-all" :size="14" />
            </div>
          </div>
          <div v-else class="text-center py-8">
            <div class="text-slate-200 flex justify-center mb-2">
              <File :size="48" />
            </div>
            <p class="text-sm text-slate-400">暂无上传历史</p>
          </div>
        </div>

        <!-- Tips Card -->
        <div class="bg-gradient-to-br from-primary-500 to-primary-700 rounded-3xl p-6 text-white shadow-xl shadow-primary-100">
          <h4 class="font-bold mb-2 flex items-center gap-2">
            <AlertCircle :size="18" />
            温馨提示
          </h4>
          <ul class="text-sm space-y-2 text-primary-50 opacity-90">
            <li>• 每个文件最大支持 500MB 上传。</li>
            <li>• 记录将永久保存在 MySQL 数据库。</li>
          </ul>
        </div>
      </section>
    </div>

    <!-- Notifications Layout (Absolute) -->
    <transition name="toast">
      <div 
        v-if="showNotification"
        class="fixed top-8 right-8 z-[100] px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 glass border"
        :class="notificationType === 'success' ? 'border-green-100 shadow-green-100' : 'border-red-100 shadow-red-100'"
      >
        <div 
          class="w-8 h-8 rounded-full flex items-center justify-center"
          :class="notificationType === 'success' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'"
        >
          <CheckCircle2 v-if="notificationType === 'success'" :size="18" />
          <AlertCircle v-else :size="18" />
        </div>
        <div>
          <p class="text-sm font-bold" :class="notificationType === 'success' ? 'text-green-800' : 'text-red-800'">
            {{ notificationType === 'success' ? '同步成功' : '操作提示' }}
          </p>
          <p class="text-xs text-slate-600">{{ notificationMessage }}</p>
        </div>
      </div>
    </transition>

    <!-- Custom Dialog: Delete Confirmation -->
    <transition name="fade">
      <div v-if="showDeleteConfirm" class="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
        <div class="bg-white rounded-3xl w-full max-w-sm p-8 shadow-2xl animate-in fade-in zoom-in duration-300">
          <div class="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Trash2 :size="32" />
          </div>
          <h4 class="text-xl font-bold text-center text-slate-900 mb-2">确认移除文件？</h4>
          <p class="text-slate-500 text-center mb-8 px-4">这将从待上传列表中移除该文件，不会删除本地原始文件。</p>
          <div class="flex gap-4">
            <button 
              @click="showDeleteConfirm = false"
              class="flex-1 py-3 rounded-xl font-semibold text-slate-400 hover:bg-slate-50 transition-colors"
            >
              取消
            </button>
            <button 
              @click="handleDelete"
              class="flex-1 py-3 rounded-xl font-semibold bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-100 transition-colors"
            >
              确认移除
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Modal: Media Preview -->
    <transition name="fade">
      <div v-if="previewItem" class="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-md">
        <button @click="previewItem = null" class="absolute top-8 right-8 text-white/50 hover:text-white transition-colors">
          <X :size="32" />
        </button>
        <div class="w-full max-w-4xl max-h-[80vh] flex flex-col items-center">
          <div class="bg-white/5 rounded-3xl p-2 mb-4 border border-white/10">
            <img 
              v-if="previewItem.type.startsWith('image')" 
              :src="previewItem.preview" 
              class="max-w-full max-h-[70vh] rounded-2xl object-contain shadow-2xl"
            />
            <div v-else class="text-white text-center py-20">
              <Video :size="64" class="mx-auto mb-4 opacity-50" />
              <p class="text-sm opacity-50">{{ previewItem.name }}</p>
            </div>
          </div>
          <div class="text-center">
            <h5 class="text-white font-medium mb-1">{{ previewItem.name }}</h5>
            <p class="text-white/40 text-sm">{{ previewItem.size }} • {{ previewItem.type }}</p>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.toast-enter-active, .toast-leave-active {
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}
.toast-enter-from { transform: translateX(100%) scale(0.9); opacity: 0; }
.toast-leave-to { transform: translateX(100%) scale(0.9); opacity: 0; }

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

/* Scrollbar styling */
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: #e2e8f0;
  border-radius: 10px;
}
::-webkit-scrollbar-thumb:hover {
  background: #cbd5e1;
}
</style>
