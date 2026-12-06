import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookmarkPlus, Plus, Trash2, X } from 'lucide-react';
import {
  CameraFraming,
  ComposerSceneStep,
  EnvironmentId,
  FacialExpression,
  FoodKind,
  GatherableObjectKind,
  OverlayConfig,
  ReusableActionCategory,
  ReusableActionPreset,
} from '../types/animation';
import { CAMERA_FRAMING_LABELS, ENVIRONMENTS } from '../data/presets';
import {
  FOOD_CATALOG,
  composerStepsToPlan,
  presetToComposerStep,
} from '../engine/actionLibrary';
import { renderDocumentaryFrame } from '../engine/environmentRenderer';
import { resolveTimelineBehavior } from '../engine/behaviorController';

interface ActionLibraryModalViewProps {
  presets: ReusableActionPreset[];
  overlay: OverlayConfig;
  onAddStepToSequence: (step: ComposerSceneStep) => void;
  onSaveCustomPreset: (preset: Omit<ReusableActionPreset, 'id' | 'isBuiltIn'>) => void;
  onDeleteCustomPreset: (presetId: string) => void;
  onClose: () => void;
}

const CATEGORY_FILTERS: { id: 'all' | ReusableActionCategory; label: string }[] = [
  { id: 'all', label: 'All Scenes' },
  { id: 'environment', label: 'Villages & Temple' },
  { id: 'water', label: 'Galilee & Jordan' },
  { id: 'acting', label: 'Teaching & Prayer' },
  { id: 'gathering', label: 'Miracles & Bread' },
  { id: 'locomotion', label: 'Journeys' },
  { id: 'posture', label: 'Rest & Reflection' },
];

const OBJECT_LABELS: Record<GatherableObjectKind, string> = {
  nazareth_village: 'Nazareth Village Courtyard',
  capernaum_village: 'Capernaum Fishing Village',
  jerusalem_temple: 'Second Temple Jerusalem',
  galilee_boats: 'Sea of Galilee & Wooden Boats',
  synagogue_hall: 'First-Century Galilean Synagogue',
  upper_room: 'The Upper Room (Jerusalem)',
  gethsemane_grove: 'Garden of Gethsemane Olive Grove',
  golgotha_hill: 'Golgotha Ridge Outside Jerusalem',
  empty_tomb: 'Hewn Stone Garden Tomb',
  bethany_house: 'House of Mary, Martha & Lazarus',
  jordan_river: 'Jordan River & Wilderness Reeds',
  water_stream: 'Galilean Stream & Stone Well',
  wash_rock: 'Shoreline Stone Pier',
  campsite_hearth: 'Courtyard Hearth & Lamp Table',
  fruit_tree: 'Galilean Olive & Fig Grove',
  berry_bush: 'Hillside Vineyard',
  nut_tree: 'Almond Tree Terrace',
  soil_patch: 'Wheat Field & Path',
  privacy_thicket: 'Solitary Hillside Grove',
  leaf_patch: 'Hillside Grass & Wild Mustard',
  grooming_log: 'Wayside Stone Bench',
  tooth_twig: 'Olive & Willow Branch',
  primitive_shelter: 'Stone Courtyard Wall',
  drying_rack: 'Fisherman Net Drying Rack',
  dzudzuana_cave: 'Judean Desert Cave',
  hadza_camp: 'Desert Pilgrim Camp',
  dogon_village: 'Hill Country Mud-Brick Houses',
  excavation_site: 'Ancient Scroll & Stone Archive',
  egypt_temple: 'Herodian Stone Colonnade',
  tsimane_coop: 'Bethany Fellowship Courtyard',
  baikal_burial: 'Judean Hillside Limestone Niche',
  arma_veirana_cave: 'Wilderness Cavern Shelf',
  upward_sun_pit: 'Courtyard Lamp Hearth',
  stone_tools_teeth: 'Ancient Judean Pottery & Scrolls',
  none: 'Open Galilean Road',
};

const EXPRESSION_OPTIONS: { id: FacialExpression; label: string }[] = [
  { id: FacialExpression.DETERMINED, label: 'Determined' },
  { id: FacialExpression.CURIOUS, label: 'Curious' },
  { id: FacialExpression.HAPPY, label: 'Happy' },
  { id: FacialExpression.CONFIDENT, label: 'Confident' },
  { id: FacialExpression.ALERT, label: 'Alert' },
  { id: FacialExpression.THOUGHTFUL, label: 'Thoughtful' },
  { id: FacialExpression.EMBARRASSED, label: 'Embarrassed' },
  { id: FacialExpression.DISGUSTED, label: 'Disgusted' },
  { id: FacialExpression.RELIEVED, label: 'Relieved' },
  { id: FacialExpression.CONCENTRATING, label: 'Concentrating' },
  { id: FacialExpression.TIRED, label: 'Tired' },
  { id: FacialExpression.PAIN, label: 'Pain' },
  { id: FacialExpression.SATISFIED, label: 'Satisfied' },
];

const FRAMING_OPTIONS: CameraFraming[] = [
  'gentle_tracking',
  'wide_establishing',
  'aerial_establishing',
  'pull_back_reveal',
  'front_tracking',
  'over_shoulder',
  'object_focus',
  'side_view',
  'closer_character',
  'extreme_closeup',
  'camera_orbit',
  'wide_scale',
  'basket_closeup_to_wide',
];

export const ActionLibraryModalView: React.FC<ActionLibraryModalViewProps> = ({
  presets,
  overlay,
  onAddStepToSequence,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onClose,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ReusableActionCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(presets[0]?.id ?? 'nazareth_village_walk');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const selectedPreset = useMemo(
    () => presets.find((p) => p.id === selectedId) ?? presets[0],
    [presets, selectedId]
  );

  const [draftName, setDraftName] = useState(selectedPreset?.name ?? '');
  const [draftEnv, setDraftEnv] = useState<EnvironmentId>(
    selectedPreset?.environment ?? EnvironmentId.GRASSLANDS
  );
  const [draftObject, setDraftObject] = useState<GatherableObjectKind>(
    selectedPreset?.targetObject ?? 'nazareth_village'
  );
  const [draftFood, setDraftFood] = useState<FoodKind | undefined>(selectedPreset?.foodKind);
  const [draftDuration, setDraftDuration] = useState<number>(
    selectedPreset?.defaultDurationSec ?? 12
  );
  const [draftWalkDist, setDraftWalkDist] = useState<number>(
    selectedPreset?.walkDistanceUnits ?? 3.0
  );
  const [draftItemCount, setDraftItemCount] = useState<number>(
    selectedPreset?.itemCount ?? 3
  );
  const [draftFraming, setDraftFraming] = useState<CameraFraming>(
    selectedPreset?.cameraFraming ?? 'gentle_tracking'
  );
  const [draftExpr, setDraftExpr] = useState<FacialExpression>(
    selectedPreset?.expression ?? FacialExpression.CURIOUS
  );

  const selectPreset = (preset: ReusableActionPreset) => {
    setSelectedId(preset.id);
    setDraftName(preset.name);
    setDraftEnv(preset.environment);
    setDraftObject(preset.targetObject);
    setDraftFood(preset.foodKind);
    setDraftDuration(preset.defaultDurationSec);
    setDraftWalkDist(preset.walkDistanceUnits);
    setDraftItemCount(preset.itemCount);
    setDraftFraming(preset.cameraFraming);
    setDraftExpr(preset.expression);
    setSavedNotice(null);
  };

  const filteredPresets = useMemo(
    () =>
      categoryFilter === 'all'
        ? presets
        : presets.filter((p) => p.category === categoryFilter),
    [presets, categoryFilter]
  );

  const isForagingObject =
    draftObject === 'fruit_tree' ||
    draftObject === 'berry_bush' ||
    draftObject === 'nut_tree' ||
    draftObject === 'soil_patch';

  const previewStep = useMemo<ComposerSceneStep>(() => {
    return presetToComposerStep(selectedPreset, {
      title: draftName.trim() || selectedPreset.name,
      environment: draftEnv,
      targetObject: draftObject,
      foodKind: isForagingObject ? draftFood : undefined,
      durationSec: Math.max(4, Math.min(60, draftDuration)),
      walkDistanceUnits: Math.max(0.5, Math.min(10, draftWalkDist)),
      itemCount: Math.max(0, Math.min(8, draftItemCount)),
      cameraFraming: draftFraming,
      expression: draftExpr,
    });
  }, [
    selectedPreset,
    draftName,
    draftEnv,
    draftObject,
    draftFood,
    draftDuration,
    draftWalkDist,
    draftItemCount,
    draftFraming,
    draftExpr,
  ]);

  const previewScenes = useMemo(
    () => composerStepsToPlan([previewStep]).scenes,
    [previewStep]
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewMeta, setPreviewMeta] = useState<{ label: string; items: number }>({
    label: 'Ready',
    items: 0,
  });

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const dur = Math.max(4, previewScenes[0]?.durationSec ?? 12);

    const tick = (now: number) => {
      const elapsed = ((now - start) / 1000) % dur;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderDocumentaryFrame(
            ctx,
            canvas.width,
            canvas.height,
            previewScenes,
            { ...overlay, showChannelTitle: false, showSubscribeButton: false },
            elapsed
          );
          const resolved = resolveTimelineBehavior(previewScenes, elapsed);
          setPreviewMeta({
            label: resolved.behavior.behaviorLabel,
            items: resolved.behavior.basketItems.length,
          });
        }
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [previewScenes, overlay]);

  const handleSavePreset = () => {
    const cleanName = draftName.trim() || `${selectedPreset.name} (Custom)`;
    onSaveCustomPreset({
      name: cleanName,
      category: selectedPreset.category,
      description: selectedPreset.description,
      characterId: 'jesus',
      environment: draftEnv,
      actionMode: selectedPreset.actionMode,
      targetObject: draftObject,
      foodKind: isForagingObject ? draftFood : undefined,
      defaultDurationSec: Math.max(4, Math.min(60, draftDuration)),
      walkDistanceUnits: Math.max(0.5, Math.min(10, draftWalkDist)),
      itemCount: Math.max(0, Math.min(8, draftItemCount)),
      cameraFraming: draftFraming,
      expression: draftExpr,
      gait: selectedPreset.gait,
      prop: selectedPreset.prop,
      requiresDiggingStick: selectedPreset.requiresDiggingStick,
      putsBasketDown: selectedPreset.putsBasketDown,
    });
    setSavedNotice(`Saved "${cleanName}" to Action Library`);
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-[#1E2D4A] flex items-start justify-between gap-4 shrink-0">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F5EFE2]">
            REVELORA — Biblical Action &amp; Landmark Library
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Configure Jesus&apos;s setting, first-century landmark, camera framing, expression, walk distance, and pacing—then insert into any episode timeline.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F5EFE2] hover:bg-[#17223B] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Left List: Filterable Reusable Action Presets */}
        <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#1E2D4A] flex flex-col min-h-0 bg-[#0E1729]">
          <div className="px-4 py-3 border-b border-[#1E2D4A] flex flex-wrap gap-1.5">
            {CATEGORY_FILTERS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors ${
                  categoryFilter === cat.id
                    ? 'border-[#D4AF37] bg-[#17223B] text-[#F5EFE2]'
                    : 'border-[#1E2D4A] bg-[#10192D] text-[#94A3B8] hover:text-[#F5EFE2]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {filteredPresets.map((preset) => {
              const active = preset.id === selectedPreset?.id;
              return (
                <div
                  key={preset.id}
                  className={`rounded-lg border p-3 transition-colors ${
                    active
                      ? 'border-[#D4AF37] bg-[#17223B]'
                      : 'border-[#1E2D4A] bg-[#10192D] hover:border-[#2C3F66]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => selectPreset(preset)}
                      className="text-left flex-1 min-w-0"
                    >
                      <div className="text-xs font-semibold text-[#F5EFE2] truncate">
                        {preset.name}
                      </div>
                      <div className="text-[11px] text-[#94A3B8] mt-0.5 font-mono tabular-nums">
                        {preset.isBuiltIn ? 'Built-in' : 'Saved Preset'} · {preset.category} ·{' '}
                        {preset.defaultDurationSec}s
                      </div>
                      <p className="text-[11px] text-[#C5CEDD] leading-relaxed mt-1.5 line-clamp-2">
                        {preset.description}
                      </p>
                    </button>

                    {!preset.isBuiltIn && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomPreset(preset.id)}
                        title="Delete custom preset"
                        aria-label={`Delete ${preset.name}`}
                        className="p-1 text-[#94A3B8] hover:text-[#FCA5A5] transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Pane: Live Preview + Configurator */}
        <div className="lg:col-span-7 overflow-y-auto p-5 space-y-4 bg-[#10192D]">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
              <span className="truncate font-medium text-[#E5DEC9]">
                Live Scene Preview · {previewMeta.label}
              </span>
              <span className="font-mono tabular-nums shrink-0 text-[#D4AF37]">
                {OBJECT_LABELS[draftObject]}
              </span>
            </div>
            <div className="rounded-lg border border-[#1E2D4A] overflow-hidden bg-[#070C18]">
              <canvas
                ref={canvasRef}
                width={640}
                height={360}
                className="w-full h-auto block"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label
                htmlFor="preset-name-input"
                className="block text-[11px] font-medium text-[#94A3B8] mb-1"
              >
                Scene / Action Preset Title
              </label>
              <input
                id="preset-name-input"
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="w-full rounded-lg border border-[#26395E] bg-[#0A1120] px-3 py-1.5 text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label
                htmlFor="preset-env-select"
                className="block text-[11px] font-medium text-[#94A3B8] mb-1"
              >
                Environment
              </label>
              <select
                id="preset-env-select"
                value={draftEnv}
                onChange={(e) => setDraftEnv(e.target.value as EnvironmentId)}
                className="w-full rounded-lg border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
              >
                {ENVIRONMENTS.map((env) => (
                  <option key={env.id} value={env.id}>
                    {env.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="preset-object-select"
                className="block text-[11px] font-medium text-[#94A3B8] mb-1"
              >
                Biblical Landmark / Anchor
              </label>
              <select
                id="preset-object-select"
                value={draftObject}
                onChange={(e) => {
                  const nextObj = e.target.value as GatherableObjectKind;
                  setDraftObject(nextObj);
                  if (nextObj === 'berry_bush') setDraftFood('bush_berry');
                  else if (nextObj === 'nut_tree') setDraftFood('fallen_nut');
                  else if (nextObj === 'soil_patch') setDraftFood('buried_nut');
                  else if (nextObj === 'fruit_tree' && (!draftFood || FOOD_CATALOG[draftFood].targetObject !== 'fruit_tree')) {
                    setDraftFood('marula_fruit');
                  }
                }}
                className="w-full rounded-lg border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
              >
                {(
                  [
                    'nazareth_village',
                    'capernaum_village',
                    'jerusalem_temple',
                    'galilee_boats',
                    'synagogue_hall',
                    'upper_room',
                    'gethsemane_grove',
                    'golgotha_hill',
                    'empty_tomb',
                    'bethany_house',
                    'jordan_river',
                    'water_stream',
                    'fruit_tree',
                    'berry_bush',
                    'nut_tree',
                    'soil_patch',
                    'none',
                  ] as GatherableObjectKind[]
                ).map((obj) => (
                  <option key={obj} value={obj}>
                    {OBJECT_LABELS[obj]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="preset-food-select"
                className="block text-[11px] font-medium text-[#94A3B8] mb-1"
              >
                Biblical Provision / Crop
              </label>
              <select
                id="preset-food-select"
                disabled={!isForagingObject}
                value={draftFood ?? 'marula_fruit'}
                onChange={(e) => setDraftFood(e.target.value as FoodKind)}
                className="w-full rounded-lg border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 text-xs text-[#F5EFE2] disabled:opacity-45 focus:outline-none focus:border-[#D4AF37]"
              >
                {(Object.keys(FOOD_CATALOG) as FoodKind[]).map((fk) => (
                  <option key={fk} value={fk}>
                    {FOOD_CATALOG[fk].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="preset-framing-select"
                className="block text-[11px] font-medium text-[#94A3B8] mb-1"
              >
                Camera Framing
              </label>
              <select
                id="preset-framing-select"
                value={draftFraming}
                onChange={(e) => setDraftFraming(e.target.value as CameraFraming)}
                className="w-full rounded-lg border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
              >
                {FRAMING_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {CAMERA_FRAMING_LABELS[f]}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              <div>
                <label
                  htmlFor="preset-duration-input"
                  className="block text-[11px] font-medium text-[#94A3B8] mb-1"
                >
                  Duration (s)
                </label>
                <input
                  id="preset-duration-input"
                  type="number"
                  min={4}
                  max={60}
                  step={1}
                  value={draftDuration}
                  onChange={(e) => setDraftDuration(Math.max(4, Number(e.target.value) || 4))}
                  className="w-full rounded-lg border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 font-mono tabular-nums text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label
                  htmlFor="preset-dist-input"
                  className="block text-[11px] font-medium text-[#94A3B8] mb-1"
                >
                  Walk Distance
                </label>
                <input
                  id="preset-dist-input"
                  type="number"
                  min={0.5}
                  max={10}
                  step={0.2}
                  value={draftWalkDist}
                  onChange={(e) => setDraftWalkDist(Math.max(0.5, Number(e.target.value) || 0.5))}
                  className="w-full rounded-lg border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 font-mono tabular-nums text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label
                  htmlFor="preset-items-input"
                  className="block text-[11px] font-medium text-[#94A3B8] mb-1"
                >
                  Prop / Harvest Count
                </label>
                <input
                  id="preset-items-input"
                  type="number"
                  min={0}
                  max={8}
                  step={1}
                  value={draftItemCount}
                  onChange={(e) => setDraftItemCount(Math.max(0, Math.min(8, Number(e.target.value) || 0)))}
                  className="w-full rounded-lg border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 font-mono tabular-nums text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <span className="block text-[11px] font-medium text-[#94A3B8] mb-1">
                Character Expression
              </span>
              <div className="flex flex-wrap gap-1.5">
                {EXPRESSION_OPTIONS.map((exp) => (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => setDraftExpr(exp.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors ${
                      draftExpr === exp.id
                        ? 'border-[#D4AF37] bg-[#17223B] text-[#F5EFE2]'
                        : 'border-[#1E2D4A] bg-[#0E1729] text-[#94A3B8] hover:text-[#F5EFE2]'
                    }`}
                  >
                    {exp.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {savedNotice && (
            <p className="text-xs text-[#D4AF37]">{savedNotice}</p>
          )}

          <div className="pt-2 border-t border-[#1E2D4A] flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleSavePreset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#26395E] bg-[#141E36] text-xs font-medium text-[#F5EFE2] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Save as Reusable Preset</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onAddStepToSequence(previewStep);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0A1120] text-xs font-semibold hover:bg-[#E5C158] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Step to Sequence</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
