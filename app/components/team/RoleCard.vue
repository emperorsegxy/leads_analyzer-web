<script setup lang="ts">
import type { Member, Role } from '#shared/contract'
import { ASSIGNABLE_ROLES, PERMISSIONS, can } from '#shared/contract'

const props = defineProps<{ member: Member, editable: boolean }>()
const emit = defineEmits<{ changed: [] }>()
const { show } = useToast()
const saving = ref(false)
const options = ASSIGNABLE_ROLES.map(value => ({ value, name: roleLabels[value].name }))
const locked = computed(() => !props.editable || props.member.role === 'owner' || saving.value)

async function change(role: Role | null) {
  if (!role || role === props.member.role) return
  saving.value = true
  try {
    await $fetch(`/api/members/${props.member.id}`, { method: 'PATCH', body: { role } })
    emit('changed')
  }
  catch (error) { show(errorText(error)) }
  finally { saving.value = false }
}
</script>

<template>
  <section class="card">
    <div class="row"><UserAvatar :name="member.name" :color="member.color" :size="46" /><div class="grow"><h2>What {{ member.name.split(' ')[0] }} can do</h2><span class="muted">{{ member.role === 'owner' ? 'Owners can do everything. Hand it over to change this.' : roleLabels[member.role].can }}</span></div></div>
    <ChoicePills class="roles" label="Role" :options="options" :disabled="locked" :model-value="member.role === 'owner' ? null : member.role" @update:model-value="change" />
    <ul>
      <li v-for="permission in PERMISSIONS" :key="permission" :class="{ off: !can(member.role, permission) }">
        <IconTile :icon="permissionLabels[permission].icon" :color="can(member.role, permission) ? permissionLabels[permission].color : 'grey'" :size="40" />
        <span class="grow">{{ permissionLabels[permission].name }}</span>
        <BaseChip :color="can(member.role, permission) ? 'green' : 'grey'">{{ can(member.role, permission) ? 'Yes' : 'No' }}</BaseChip>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.roles { margin-top: 18px; }
ul { margin: 14px 0 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 14px; padding: 9px 0; transition: color .4s; }
.off { color: var(--ink-muted); }
.off :deep(.tile) { transform: scale(.88); }
</style>
