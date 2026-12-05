import { computed, getCurrentInstance, type ComputedRef, type Ref } from 'vue';
import { playerButtonLabel, readHostTranslate } from './player_labels';

export const usePlayPauseLabel = (showPause: Ref<boolean>): ComputedRef<string> => {
  const instance = getCurrentInstance();
  // Read $t when the label is evaluated, not here: legacy vue-i18n installs it in beforeCreate, after setup.
  return computed(() => playerButtonLabel(showPause.value, readHostTranslate(instance?.proxy)));
};
