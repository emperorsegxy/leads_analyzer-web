<script setup lang="ts">
import type { Member, Service, Team, TeamInput } from '#shared/contract'
import { COLORS, TEAM_ICONS, teamInputSchema } from '#shared/contract'

const props = defineProps<{ team: Team | null, teams: Team[], members: Member[], services: Service[], myId: string }>()
const emit = defineEmits<{ saved: [message: string], close: [] }>()

const blank = (): TeamInput => ({ name: '', icon: 'spark', color: 'pink', serviceIds: [], memberIds: [props.myId] })
const copy = (t: Team): TeamInput => ({ name: t.name, icon: t.icon, color: t.color, serviceIds: [...t.serviceIds], memberIds: [...t.memberIds] })
const draft = ref(props.team ? copy(props.team) : blank())
const busy = ref(false)
const failure = ref('')

const problem = computed(() => {
  const name = draft.value.name.trim().toLowerCase()
  if (name && props.teams.some(t => t.id !== props.team?.id && t.name.toLowerCase() === name)) return 'Another team already has that name.'
  return teamInputSchema.safeParse(draft.value).error?.issues[0]?.message ?? ''
})
function toggle(list: 'serviceIds' | 'memberIds', id: string) {
  const ids = draft.value[list]
  draft.value[list] = ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]
}
async function run(work: () => Promise<unknown>, message: string) {
  busy.value = true
  failure.value = ''
  try {
    await work()
    emit('saved', message)
  }
  catch (error) { failure.value = errorText(error) }
  finally { busy.value = false }
}
const save = () => props.team
  ? run(() => $fetch(`/api/teams/${props.team!.id}`, { method: 'PUT', body: draft.value }), 'Changes saved')
  : run(() => $fetch('/api/teams', { method: 'POST', body: draft.value }), `${draft.value.name.trim()} created`)
const remove = () => {
  if (confirm(`Delete ${props.team!.name}? Its leads and people stay.`)) run(() => $fetch(`/api/teams/${props.team!.id}`, { method: 'DELETE' }), 'Team deleted')
}
</script>

<template>
  <form class="card editor" @submit.prevent="save">
    <div class="row">
      <IconTile :icon="draft.icon" :color="draft.color" :size="60" />
      <div class="grow"><label class="label" for="team-name">Team name</label><input id="team-name" v-model="draft.name" class="field" maxlength="40" placeholder="For example, Lagos sales"></div>
    </div>
    <div class="two">
      <fieldset><legend>Colour</legend><div class="wrap-row">
        <button v-for="color in COLORS" :key="color" type="button" class="swatch" :data-color="color" :aria-label="color" :aria-pressed="draft.color === color" @click="draft.color = color"><AppIcon v-if="draft.color === color" name="tick" :size="19" /></button>
      </div></fieldset>
      <fieldset><legend>Icon</legend><div class="wrap-row">
        <button v-for="icon in TEAM_ICONS" :key="icon" type="button" class="glyph" :data-color="draft.color" :aria-label="icon" :aria-pressed="draft.icon === icon" @click="draft.icon = icon"><AppIcon :name="icon" /></button>
      </div></fieldset>
    </div>
    <fieldset><legend>Who’s in it</legend><div class="wrap-row"><ToggleTag v-for="person in members" :key="person.id" :on="draft.memberIds.includes(person.id)" :color="draft.color" @click="toggle('memberIds', person.id)">{{ person.name }}</ToggleTag></div></fieldset>
    <fieldset><legend>Services it sells <span class="muted">{{ draft.serviceIds.length }} of {{ services.length }}</span></legend><div class="wrap-row"><ToggleTag v-for="service in services" :key="service.id" :on="draft.serviceIds.includes(service.id)" :color="draft.color" @click="toggle('serviceIds', service.id)">{{ service.name }}</ToggleTag></div></fieldset>
    <div class="wrap-row">
      <button class="btn primary" :disabled="!!problem || busy">{{ team ? 'Save changes' : 'Create team' }}</button>
      <button type="button" class="btn" @click="emit('close')">Cancel</button>
      <button v-if="team && teams.length > 1" type="button" class="btn danger" :disabled="busy" @click="remove">Delete team</button>
    </div>
    <p class="muted small" role="status">{{ failure || problem || 'Leads matched to these services go to this team.' }}</p>
  </form>
</template>

<style scoped>
.editor { display: grid; gap: 22px; margin-top: 16px; }
.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
.swatch, .glyph { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 15px; cursor: pointer; transition: transform .45s var(--spring), background .4s, color .4s; }
.swatch { background: var(--c); color: #fff; }
.glyph { background: var(--grey-tint); color: var(--grey); }
.glyph[aria-pressed="true"] { background: var(--c); color: #fff; }
.swatch:hover, .glyph:hover { transform: scale(1.1); }
.danger { margin-left: auto; }
@media (max-width: 720px) { .two { grid-template-columns: minmax(0, 1fr); } }
</style>
