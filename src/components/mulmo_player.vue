<template>
  <div class="items-center justify-center w-full">
    <div
      class="w-full flex items-center justify-center overflow-hidden"
      :class="{ '[&>*]:w-full [&>*]:h-full': mediaAspectRatio }"
      :style="aspectStyle"
    >
      <div v-if="videoWithAudioSource" class="group relative">
        <video
          ref="videoWithAudioRef"
          :src="videoWithAudioSource"
          class="mulmocast-video mx-auto h-auto max-h-[80vh] w-auto object-contain"
          :controls="true"
          playsinline="true"
          @play="handlePlay"
          @pause="handlePause"
          @ended="handleEnded"
        />
        <div
          class="play-overlay absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"
        >
          <button
            class="pointer-events-auto w-16 h-16 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center transition-colors cursor-pointer"
            :aria-label="playPauseLabel"
            @click="showPauseButton ? pauseMedia() : play()"
          >
            <svg v-if="!showPauseButton" class="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
            <svg v-else class="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          </button>
        </div>
      </div>
      <div v-else-if="soundEffectSource || videoSource" class="group relative inline-block">
        <video
          ref="videoRef"
          class="mulmocast-video mx-auto h-auto max-h-[80vh] w-auto object-contain"
          :src="soundEffectSource || videoSource"
          :controls="!audioIsLonger"
          playsinline="true"
          @play="handleVideoPlay"
          @pause="handleVideoPause"
          @ended="handleVideoEnd"
          @seeked="handleVideoSeeked"
          @loadedmetadata="checkDurations"
        />
        <audio
          v-if="audioSource"
          ref="audioSyncRef"
          :src="audioSource"
          :controls="true"
          :class="audioIsLonger ? 'mulmocast-audio absolute bottom-0 left-0 w-full' : 'hidden'"
          @ended="handleAudioEnd"
          @seeked="handleAudioSeeked"
          @play="handleAudioSyncPlay"
          @pause="handleAudioSyncPause"
          @loadedmetadata="checkDurations"
          @canplay="handleAudioSyncCanPlay"
        />
        <div
          class="play-overlay absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"
        >
          <button
            class="pointer-events-auto w-16 h-16 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center transition-colors cursor-pointer"
            :aria-label="playPauseLabel"
            @click="showPauseButton ? pauseMedia() : play()"
          >
            <svg v-if="!showPauseButton" class="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
            <svg v-else class="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          </button>
        </div>
      </div>
      <div v-else-if="audioSource" class="group relative inline-block">
        <img
          v-if="imageSource"
          :src="imageSource"
          class="mx-auto h-auto max-h-[80vh] w-auto object-contain"
          alt="Background"
        />
        <img v-else :src="mulmoImage" class="mx-auto h-auto max-h-[80vh] w-auto object-contain" alt="Background" />
        <audio
          ref="audioRef"
          class="mulmocast-audio absolute inset-0 w-full h-full"
          :src="audioSource"
          :controls="true"
          @play="handlePlay"
          @pause="handlePause"
          @ended="handleEnded"
          @canplay="handleAudioCanPlay"
        />
        <div
          class="play-overlay absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"
        >
          <button
            class="pointer-events-auto w-16 h-16 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center transition-colors cursor-pointer"
            :aria-label="playPauseLabel"
            @click="showPauseButton ? pauseMedia() : play()"
          >
            <svg v-if="!showPauseButton" class="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
            <svg v-else class="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          </button>
        </div>
      </div>
      <div v-else-if="imageSource" class="group relative inline-block">
        <img :src="imageSource" class="max-w-full max-h-full object-contain" />
        <div
          class="play-overlay absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"
        >
          <button
            class="pointer-events-auto w-16 h-16 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center transition-colors cursor-pointer"
            :aria-label="playPauseLabel"
            @click="showPauseButton ? pauseMedia() : play()"
          >
            <svg v-if="!showPauseButton" class="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
            <svg v-else class="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          </button>
        </div>
      </div>
      <div v-else>No media available</div>
    </div>
    <div v-if="text" class="mt-4 px-6 py-4 text-left">
      <p class="text-lg leading-relaxed font-sans text-gray-800">
        {{ text }}
      </p>
      <p
        v-if="originalText && originalText !== text"
        class="text-base leading-relaxed font-sans text-gray-400 mt-3 italic"
      >
        {{ originalText }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, getCurrentInstance } from 'vue';
import { cancellableSleep, resolveAspectRatio } from './utils';
import { playerButtonLabel } from './player_labels';
import {
  determineAudioIsLonger,
  computeVideoVolume,
  computeSeekSyncTarget,
  shouldTransitionOnVideoEnd,
  shouldTransitionOnAudioEnd,
  shouldEmitPauseOnVideoPause,
} from './media_sync';
export interface MulmoPlayerProps {
  index: number;
  videoWithAudioSource?: string;
  soundEffectSource?: string;
  videoSource?: string;
  imageSource?: string;
  audioSource?: string;
  text?: string;
  originalText?: string;
  duration?: number;
  defaultLang?: string;
  currentLang?: string;
  playbackSpeed?: number;
  mediaAspectRatio?: string;
}

const aspectStyle = computed(() => {
  const ratio = resolveAspectRatio(props.mediaAspectRatio);
  return ratio ? { aspectRatio: ratio } : {};
});
const props = withDefaults(defineProps<MulmoPlayerProps>(), {
  videoWithAudioSource: undefined,
  soundEffectSource: undefined,
  videoSource: undefined,
  imageSource: undefined,
  audioSource: undefined,
  text: undefined,
  originalText: undefined,
  duration: undefined,
  defaultLang: undefined,
  currentLang: undefined,
  playbackSpeed: 1,
  mediaAspectRatio: undefined,
});

const mulmoImage = 'https://github.com/receptron/mulmocast-cli/blob/main/assets/images/mulmocast_credit.png?raw=true';

const emit = defineEmits(['play', 'pause', 'ended']);

const videoWithAudioRef = ref<HTMLVideoElement>();
const videoRef = ref<HTMLVideoElement>();
const audioSyncRef = ref<HTMLAudioElement>();
const audioRef = ref<HTMLAudioElement>();

const audioIsLonger = ref(false);
const isAudioSourceChanging = ref(false);

const checkDurations = () => {
  if (videoRef.value && audioSyncRef.value && !isNaN(videoRef.value.duration) && !isNaN(audioSyncRef.value.duration)) {
    audioIsLonger.value = determineAudioIsLonger(audioSyncRef.value.duration, videoRef.value.duration);
  }
};

// Control video volume based on media pattern
const updateVideoVolume = () => {
  if (!videoRef.value) return;
  videoRef.value.volume = computeVideoVolume({
    soundEffectSource: props.soundEffectSource,
    videoSource: props.videoSource,
    audioSource: props.audioSource,
    currentLang: props.currentLang,
    defaultLang: props.defaultLang,
  });
};

// Update playback speed for all media elements
const updatePlaybackSpeed = () => {
  const speed = props.playbackSpeed ?? 1;
  if (videoWithAudioRef.value) {
    videoWithAudioRef.value.playbackRate = speed;
  }
  if (videoRef.value) {
    videoRef.value.playbackRate = speed;
  }
  if (audioSyncRef.value) {
    audioSyncRef.value.playbackRate = speed;
  }
  if (audioRef.value) {
    audioRef.value.playbackRate = speed;
  }
};

// Watch for language or source changes
watch([() => props.currentLang, () => props.defaultLang, () => props.videoSource, () => props.audioSource], () => {
  updateVideoVolume();
});

// Track audioSource changes to suppress spurious pause events during src reload
watch(
  () => props.audioSource,
  () => {
    isAudioSourceChanging.value = true;
  }
);

// Watch for playback speed changes
watch(
  () => props.playbackSpeed,
  () => {
    updatePlaybackSpeed();
  }
);

// Watch for videoRef to be ready
watch(videoRef, (newVal) => {
  if (newVal) {
    updateVideoVolume();
    updatePlaybackSpeed();
  }
});

// Watch for other refs to be ready
watch([videoWithAudioRef, audioSyncRef, audioRef], () => {
  updatePlaybackSpeed();
});

// Update volume and playback speed on mount
onMounted(() => {
  updateVideoVolume();
  updatePlaybackSpeed();
});

// Guard against double-firing of ended event (Bug 1)
const endedEmitted = ref(false);
// Guard against emitting pause during stop() (Bug 4)
const isStopping = ref(false);
// Show pause icon during beat transitions (isStopping) to avoid play button flash
const showPauseButton = computed(() => shouldBePlaying.value || isStopping.value);
// The host may not install vue-i18n, so its $t is optional here.
const hostTranslate: unknown = getCurrentInstance()?.appContext.config.globalProperties.$t;
const playPauseLabel = computed(() => playerButtonLabel(showPauseButton.value, hostTranslate));
// AbortController for cancellable sleep in image-only beats (Bug 7)
let sleepAbortController: AbortController | null = null;

const cancelSleepTimer = () => {
  if (sleepAbortController) {
    sleepAbortController.abort();
    sleepAbortController = null;
  }
};

const handleVideoPlay = () => {
  shouldBePlaying.value = true;
  if (audioSyncRef.value && videoRef.value && !audioSyncRef.value.ended) {
    audioSyncRef.value.currentTime = videoRef.value.currentTime;
    void audioSyncRef.value.play().catch(() => {});
  }
  emit('play');
};
const handleVideoPause = (e: Event) => {
  if (
    !shouldEmitPauseOnVideoPause({
      isStopping: isStopping.value,
      videoEnded: videoRef.value?.ended ?? false,
      audioExists: !!audioSyncRef.value,
      audioEnded: audioSyncRef.value?.ended ?? true,
    })
  ) {
    return;
  }
  // Don't update shouldBePlaying if paused by browser in background
  if (!document.hidden) {
    shouldBePlaying.value = false;
  }
  // If the video is not at the end, it is determined to be a human operation.
  if (!videoRef.value?.ended && audioSyncRef?.value) {
    audioSyncRef.value?.pause();
  }
  handlePause(e);
};

const handleVideoEnd = () => {
  if (shouldTransitionOnVideoEnd(endedEmitted.value, audioSyncRef.value?.ended ?? true, !!audioSyncRef.value)) {
    handleEnded();
  }
};
const handleAudioEnd = () => {
  const videoState = videoRef.value
    ? { ended: videoRef.value.ended, duration: videoRef.value.duration, currentTime: videoRef.value.currentTime }
    : null;
  if (shouldTransitionOnAudioEnd(endedEmitted.value, videoState)) {
    handleEnded();
  }
};

const handleAudioSeeked = () => {
  if (!videoRef.value || !audioSyncRef.value) return;
  const syncTarget = computeSeekSyncTarget(
    audioSyncRef.value.currentTime,
    videoRef.value.currentTime,
    videoRef.value.duration
  );
  if (syncTarget !== null) {
    videoRef.value.currentTime = syncTarget;
  }
};

const handleAudioSyncPlay = () => {
  shouldBePlaying.value = true;
  if (videoRef.value && !videoRef.value.ended) {
    void videoRef.value.play().catch(() => {});
  }
  emit('play');
};

const handleAudioSyncPause = () => {
  if (isStopping.value) return;
  if (isAudioSourceChanging.value) return; // Suppress pause from src reload
  if (audioSyncRef.value?.ended) return;
  if (!document.hidden) {
    shouldBePlaying.value = false;
  }
  if (videoRef.value && !videoRef.value.ended) {
    videoRef.value.pause();
  }
  emit('pause');
};

// Resume audioSyncRef when it becomes ready (e.g. after language change reloads src)
const handleAudioSyncCanPlay = () => {
  if (!shouldBePlaying.value || !audioSyncRef.value?.paused || audioSyncRef.value?.ended) return;
  if (videoRef.value) {
    audioSyncRef.value.currentTime = videoRef.value.currentTime;
  }
  void audioSyncRef.value.play().catch(() => {});
};

// Resume audioRef when it becomes ready (e.g. after language change reloads src)
const handleAudioCanPlay = () => {
  if (!shouldBePlaying.value || !audioRef.value?.paused || audioRef.value?.ended) return;
  void audioRef.value.play().catch(() => {});
};

const handlePlay = () => {
  shouldBePlaying.value = true;
  emit('play');
};

const handlePause = (e: Event) => {
  // Don't emit pause during stop() - this keeps BGM playing during beat transitions
  if (isStopping.value) return;
  // Don't update shouldBePlaying if paused by browser in background
  if (!document.hidden) {
    shouldBePlaying.value = false;
  }
  const video = e.target as HTMLVideoElement;
  // It also fires on the end event, so pause is not sent in that case.
  if (video.duration !== video.currentTime) {
    emit('pause');
  }
};
const handleEnded = () => {
  if (endedEmitted.value) return;
  endedEmitted.value = true;
  shouldBePlaying.value = false;
  emit('ended');
};

const pauseMedia = () => {
  videoWithAudioRef.value?.pause();
  videoRef.value?.pause();
  audioSyncRef.value?.pause();
  audioRef.value?.pause();
};

// Track if media should be playing
const shouldBePlaying = ref(false);
let keepAliveInterval: ReturnType<typeof setInterval> | null = null;

const play = async () => {
  isStopping.value = false;
  endedEmitted.value = false;
  shouldBePlaying.value = true;
  if (videoWithAudioRef.value) {
    updatePlaybackSpeed();
    void videoWithAudioRef.value.play().catch(() => {});
  }
  if (videoRef.value) {
    updateVideoVolume();
    updatePlaybackSpeed();
    void videoRef.value.play().catch(() => {});
    if (audioSyncRef.value) {
      audioSyncRef.value.currentTime = videoRef.value.currentTime;
      void audioSyncRef.value.play().catch(() => {});
    }
  }
  if (audioRef.value) {
    updatePlaybackSpeed();
    void audioRef.value.play().catch(() => {});
  }
  if (!videoWithAudioRef.value && !videoRef.value && !audioRef.value) {
    try {
      cancelSleepTimer();
      sleepAbortController = new AbortController();
      await cancellableSleep((props.duration ?? 0) * 1000, sleepAbortController.signal);
      sleepAbortController = null;
      if (!endedEmitted.value) {
        shouldBePlaying.value = false;
        endedEmitted.value = true;
        emit('ended');
      }
    } catch {
      // Sleep was cancelled by stop()
    }
  }
};

const stop = () => {
  isStopping.value = true;
  shouldBePlaying.value = false;
  endedEmitted.value = true;
  cancelSleepTimer();
  videoWithAudioRef.value?.pause();
  videoRef.value?.pause();
  audioSyncRef.value?.pause();
  audioRef.value?.pause();
};

const handleVideoSeeked = () => {
  if (!audioSyncRef.value || !videoRef.value) return;
  if (audioSyncRef.value.ended) return;
  const syncTarget = computeSeekSyncTarget(
    videoRef.value.currentTime,
    audioSyncRef.value.currentTime,
    audioSyncRef.value.duration
  );
  if (syncTarget !== null) {
    audioSyncRef.value.currentTime = syncTarget;
  }
};

// Helper to resume a media element if paused and not ended
const tryResumeMedia = (media: HTMLMediaElement | undefined) => {
  if (media?.paused && !media.ended) {
    void media.play().catch(() => {});
  }
};

// Helper to sync and resume audio with video
const syncAndResumeAudio = (video: HTMLVideoElement, audio: HTMLAudioElement) => {
  if (audio.paused && !audio.ended) {
    if (!video.ended) {
      audio.currentTime = video.currentTime;
    }
    void audio.play().catch(() => {});
  }
};

// Resume playback helper
const resumePlayback = () => {
  if (!shouldBePlaying.value) return;

  tryResumeMedia(videoWithAudioRef.value);

  // For video + audio sync case
  if (videoRef.value && audioSyncRef.value) {
    tryResumeMedia(videoRef.value);
    syncAndResumeAudio(videoRef.value, audioSyncRef.value);
  } else {
    tryResumeMedia(videoRef.value);
  }

  tryResumeMedia(audioRef.value);
};

// Handle background tab - prevent pause when tab becomes hidden
const handleVisibilityChange = () => {
  if (document.hidden && shouldBePlaying.value) {
    // Start aggressive keep-alive when tab is hidden
    if (!keepAliveInterval) {
      keepAliveInterval = setInterval(resumePlayback, 500);
    }
  } else if (!document.hidden) {
    // Stop keep-alive when tab is visible
    if (keepAliveInterval) {
      clearInterval(keepAliveInterval);
      keepAliveInterval = null;
    }
  }
};

// Listen for pause events to resume immediately
const handleForcedPause = () => {
  if (document.hidden && shouldBePlaying.value) {
    setTimeout(resumePlayback, 50);
  }
};

onMounted(() => {
  document.addEventListener('visibilitychange', handleVisibilityChange);

  // Add pause listeners to all media elements
  videoWithAudioRef.value?.addEventListener('pause', handleForcedPause);
  videoRef.value?.addEventListener('pause', handleForcedPause);
  audioRef.value?.addEventListener('pause', handleForcedPause);
  audioSyncRef.value?.addEventListener('pause', handleForcedPause);
});

onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange);

  // Clean up pause listeners
  videoWithAudioRef.value?.removeEventListener('pause', handleForcedPause);
  videoRef.value?.removeEventListener('pause', handleForcedPause);
  audioRef.value?.removeEventListener('pause', handleForcedPause);
  audioSyncRef.value?.removeEventListener('pause', handleForcedPause);

  // Clean up interval
  if (keepAliveInterval) {
    clearInterval(keepAliveInterval);
    keepAliveInterval = null;
  }

  // Cancel pending sleep timer
  cancelSleepTimer();
});

defineExpose({
  play,
  stop,
});
</script>

<style scoped>
/* Touch devices: always show play/pause overlay */
@media (hover: none) {
  .play-overlay {
    opacity: 0.6;
  }

  .play-overlay:active {
    opacity: 1;
  }
}
</style>
