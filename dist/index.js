import { Fragment, computed, createBlock, createCommentVNode, createElementBlock, createElementVNode, createTextVNode, createVNode, defineComponent, h, inject, normalizeClass, normalizeStyle, openBlock, provide, ref, renderList, renderSlot, resolveComponent, resolveDynamicComponent, toDisplayString, unref, watch, withCtx } from "vue";
import { Head, Link, usePage } from "@inertiajs/vue3";
import { StudeoAlert, StudeoBadge, StudeoButton, StudeoCard, StudeoDialog, StudeoFileInput, StudeoHeading, StudeoInput, StudeoSelect, StudeoSwitch, StudeoText, StudeoTextarea, isSafeUrl } from "@studeo/vue-ui";
// resources/js/client/createContentClient.ts
var DEFAULT_CONTENT_ENDPOINTS = {
	draft_start: "/_content-editor/draft/start",
	draft_promote: "/_content-editor/draft/promote",
	draft_discard: "/_content-editor/draft/discard",
	sections_store: "/_content-editor/documents/{document}/sections",
	sections_update: "/_content-editor/sections/{section}",
	sections_reorder: "/_content-editor/documents/{document}/sections/order",
	sections_destroy: "/_content-editor/sections/{section}",
	articles_store: "/_content-editor/sections/{section}/articles",
	articles_stamp: "/_content-editor/sections/{section}/articles/stamp",
	articles_update: "/_content-editor/articles/{article}",
	articles_reorder: "/_content-editor/sections/{section}/articles/order",
	articles_destroy: "/_content-editor/articles/{article}",
	blocks_store: "/_content-editor/articles/{article}/blocks",
	blocks_update: "/_content-editor/blocks/{block}",
	blocks_reorder: "/_content-editor/articles/{article}/blocks/order",
	blocks_destroy: "/_content-editor/blocks/{block}",
	list_items_store: "/_content-editor/blocks/{block}/list-items",
	list_items_update: "/_content-editor/list-items/{listItem}",
	list_items_reorder: "/_content-editor/blocks/{block}/list-items/order",
	list_items_destroy: "/_content-editor/list-items/{listItem}",
	media_store: "/_content-editor/media"
};
var ContentApiError = class extends Error {
	status;
	code;
	errors;
	constructor(status, code, message, errors = {}) {
		super(message);
		this.name = "ContentApiError";
		this.status = status;
		this.code = code;
		this.errors = errors;
	}
};
function readMetaCsrfToken() {
	if (typeof document === "undefined") return "";
	return document.querySelector("meta[name=\"csrf-token\"]")?.content ?? "";
}
function interpolateUrl(template, params) {
	return Object.entries(params).reduce((url, [key, value]) => url.replace(`{${key}}`, encodeURIComponent(String(value))), template);
}
async function parseErrorResponse(response) {
	let payload = {};
	try {
		const parsed = await response.json();
		if (typeof parsed === "object" && parsed !== null) payload = parsed;
	} catch {}
	const code = typeof payload.error === "string" ? payload.error : `http_${response.status}`;
	const errors = typeof payload.errors === "object" && payload.errors !== null ? payload.errors : {};
	const firstFieldError = Object.values(errors).flat()[0];
	const message = typeof payload.message === "string" ? payload.message : firstFieldError ?? `Request failed with status ${response.status}.`;
	return new ContentApiError(response.status, code, message, errors);
}
function createContentClient(options = {}) {
	const endpoints = {
		...DEFAULT_CONTENT_ENDPOINTS,
		...options.endpoints ?? {}
	};
	const fetcher = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
	const resolveToken = () => options.csrfToken ?? readMetaCsrfToken();
	async function requestJson(method, url, body) {
		const token = resolveToken();
		const headers = {
			Accept: "application/json",
			"X-Requested-With": "XMLHttpRequest"
		};
		if (token !== "") headers["X-CSRF-TOKEN"] = token;
		if (body !== void 0) headers["Content-Type"] = "application/json";
		const response = await fetcher(url, {
			method,
			credentials: "same-origin",
			headers,
			body: body === void 0 ? void 0 : JSON.stringify(body)
		});
		if (!response.ok) throw await parseErrorResponse(response);
		return await response.json();
	}
	async function uploadMedia(file, uploadOptions = {}) {
		const token = resolveToken();
		const formData = new FormData();
		formData.append("file", file);
		if (uploadOptions.preset) formData.append("preset", uploadOptions.preset);
		if (uploadOptions.documentable_type) formData.append("documentable_type", uploadOptions.documentable_type);
		if (uploadOptions.documentable_id) formData.append("documentable_id", uploadOptions.documentable_id);
		const headers = {
			Accept: "application/json",
			"X-Requested-With": "XMLHttpRequest"
		};
		if (token !== "") headers["X-CSRF-TOKEN"] = token;
		const response = await fetcher(endpoints.media_store, {
			method: "POST",
			credentials: "same-origin",
			headers,
			body: formData
		});
		if (!response.ok) throw await parseErrorResponse(response);
		return await response.json();
	}
	return {
		startDraft: (body) => requestJson("POST", endpoints.draft_start, body),
		promoteDraft: (body) => requestJson("POST", endpoints.draft_promote, body),
		discardDraft: (body) => requestJson("POST", endpoints.draft_discard, body),
		createSection: (documentId, body) => requestJson("POST", interpolateUrl(endpoints.sections_store, { document: documentId }), body),
		updateSection: (sectionId, body) => requestJson("PATCH", interpolateUrl(endpoints.sections_update, { section: sectionId }), body),
		reorderSections: (documentId, body) => requestJson("PUT", interpolateUrl(endpoints.sections_reorder, { document: documentId }), body),
		deleteSection: (sectionId) => requestJson("DELETE", interpolateUrl(endpoints.sections_destroy, { section: sectionId })),
		createArticle: (sectionId, body) => requestJson("POST", interpolateUrl(endpoints.articles_store, { section: sectionId }), body),
		stampArticle: (sectionId, body) => requestJson("POST", interpolateUrl(endpoints.articles_stamp, { section: sectionId }), body),
		updateArticle: (articleId, body) => requestJson("PATCH", interpolateUrl(endpoints.articles_update, { article: articleId }), body),
		reorderArticles: (sectionId, body) => requestJson("PUT", interpolateUrl(endpoints.articles_reorder, { section: sectionId }), body),
		deleteArticle: (articleId) => requestJson("DELETE", interpolateUrl(endpoints.articles_destroy, { article: articleId })),
		createBlock: (articleId, body) => requestJson("POST", interpolateUrl(endpoints.blocks_store, { article: articleId }), body),
		updateBlock: (blockId, body) => requestJson("PATCH", interpolateUrl(endpoints.blocks_update, { block: blockId }), body),
		reorderBlocks: (articleId, body) => requestJson("PUT", interpolateUrl(endpoints.blocks_reorder, { article: articleId }), body),
		deleteBlock: (blockId) => requestJson("DELETE", interpolateUrl(endpoints.blocks_destroy, { block: blockId })),
		createListItem: (blockId, body) => requestJson("POST", interpolateUrl(endpoints.list_items_store, { block: blockId }), body),
		updateListItem: (listItemId, body) => requestJson("PATCH", interpolateUrl(endpoints.list_items_update, { listItem: listItemId }), body),
		reorderListItems: (blockId, body) => requestJson("PUT", interpolateUrl(endpoints.list_items_reorder, { block: blockId }), body),
		deleteListItem: (listItemId) => requestJson("DELETE", interpolateUrl(endpoints.list_items_destroy, { listItem: listItemId })),
		uploadMedia
	};
}
// resources/js/composables/contentContext.ts
var CONTENT_CONTEXT_KEY = Symbol("studeo.content.context");
var CONTENT_SECTION_KEY = Symbol("studeo.content.section");
var CONTENT_ARTICLE_KEY = Symbol("studeo.content.article");
var CONTENT_RENDERERS_KEY = Symbol("studeo.content.renderers");
var LIST_VARIANTS = /* @__PURE__ */ new Set([
	"bullet",
	"numbered",
	"key_value",
	"accordion",
	"cards"
]);
function useContentDocument() {
	return inject(CONTENT_CONTEXT_KEY, null);
}
function useContentSection() {
	return inject(CONTENT_SECTION_KEY, null);
}
function useContentArticle() {
	return inject(CONTENT_ARTICLE_KEY, null);
}
function useContentRenderers() {
	return inject(CONTENT_RENDERERS_KEY, {});
}
function safeContentUrl(url) {
	if (typeof url !== "string") return null;
	const trimmed = url.trim();
	if (trimmed === "" || trimmed.startsWith("//") || !isSafeUrl(trimmed)) return null;
	return trimmed;
}
function focalObjectPosition(focalX, focalY) {
	if (focalX === null || focalX === void 0) {
		if (focalY === null || focalY === void 0) return;
	}
	const format = (value) => {
		return Number(Math.max(0, Math.min(100, typeof value === "number" && Number.isFinite(value) ? value : 50)).toFixed(2)).toString();
	};
	return `${format(focalX)}% ${format(focalY)}%`;
}
function normalizeListVariant(variant) {
	if (typeof variant === "string" && LIST_VARIANTS.has(variant)) return variant;
	return "bullet";
}
function findSection(document, key) {
	if (document === null || typeof key !== "string" || key === "") return null;
	return document.sections.find((section) => section.key === key) ?? null;
}
function findArticle(document, section, path, articleKey) {
	if (typeof path === "string" && path !== "" && document !== null) {
		const [secKey, artKey] = path.split(".");
		const targetSection = findSection(document, secKey);
		if (targetSection === null || typeof artKey !== "string" || artKey === "") return null;
		return targetSection.articles.find((article) => article.key === artKey) ?? null;
	}
	if (typeof articleKey === "string" && articleKey !== "" && section !== null) return section.articles.find((article) => article.key === articleKey) ?? null;
	return null;
}
function findBlock(document, article, path, blockKey) {
	if (typeof path === "string" && path !== "" && document !== null) {
		const [secKey, artKey, blkKey] = path.split(".");
		const targetArticle = findArticle(document, null, `${secKey ?? ""}.${artKey ?? ""}`, null);
		if (targetArticle === null || typeof blkKey !== "string" || blkKey === "") return null;
		return targetArticle.blocks.find((block) => block.key === blkKey) ?? null;
	}
	if (typeof blockKey === "string" && blockKey !== "" && article !== null) return article.blocks.find((block) => block.key === blockKey) ?? null;
	return null;
}
function findBlocksInSlot(article, slotName, includeHidden) {
	if (article === null) return [];
	return article.blocks.filter((block) => block.slot === slotName && (includeHidden || block.is_visible));
}
function findBlockById(document, blockId) {
	if (document === null || blockId === null) return null;
	for (const section of document.sections) for (const article of section.articles) {
		const match = article.blocks.find((block) => block.id === blockId);
		if (match !== void 0) return {
			block: match,
			sectionKey: section.key
		};
	}
	return null;
}
var EMPTY_EDITABLE_FIELDS_MAP = {
	sections: {},
	articles: {},
	blocks: {},
	list_items: {}
};
var EMPTY_MEDIA_REQUIREMENTS_MAP = {
	default: null,
	presets: {}
};
function normalizeMediaRequirementEntry(value) {
	if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
	const record = value;
	const maxBytes = typeof record.max_bytes === "number" && Number.isFinite(record.max_bytes) && record.max_bytes > 0 ? record.max_bytes : 0;
	const accept = typeof record.accept === "string" && record.accept.trim() !== "" ? record.accept.trim() : "image/*";
	if (maxBytes <= 0) return null;
	return {
		max_bytes: maxBytes,
		accept
	};
}
function normalizeMediaRequirementsMap(map) {
	if (map === null || map === void 0 || typeof map !== "object" || Array.isArray(map)) return {
		default: null,
		presets: {}
	};
	const presets = {};
	const rawPresets = map.presets;
	if (rawPresets !== null && rawPresets !== void 0 && typeof rawPresets === "object" && !Array.isArray(rawPresets)) for (const [key, entry] of Object.entries(rawPresets)) {
		const normalized = normalizeMediaRequirementEntry(entry);
		if (normalized !== null) presets[key] = normalized;
	}
	return {
		default: normalizeMediaRequirementEntry(map.default),
		presets
	};
}
function resolveMediaRequirement(docContext, preset) {
	const fallbackMaxBytes = (docContext?.uploadMaxKb.value ?? 10240) * 1024;
	const trimmed = typeof preset === "string" ? preset.trim() : "";
	const map = docContext?.mediaRequirements.value;
	const entry = trimmed !== "" ? map?.presets[trimmed] ?? null : map?.default ?? null;
	if (entry !== null) return {
		maxBytes: entry.max_bytes,
		accept: entry.accept
	};
	return {
		maxBytes: fallbackMaxBytes,
		accept: "image/*"
	};
}
function normalizeFieldRecord(value) {
	if (value === null || typeof value !== "object" || Array.isArray(value)) return {};
	return value;
}
function normalizeEditableFieldsMap(map) {
	if (map === null || map === void 0 || Array.isArray(map)) return {
		sections: {},
		articles: {},
		blocks: {},
		list_items: {}
	};
	return {
		sections: normalizeFieldRecord(map.sections),
		articles: normalizeFieldRecord(map.articles),
		blocks: normalizeFieldRecord(map.blocks),
		list_items: normalizeFieldRecord(map.list_items)
	};
}
function isActiveDraftEditing(docContext) {
	if (docContext === null) return false;
	return docContext.editable.value && !docContext.preview.value && docContext.document.value?.state === "draft";
}
function resolveSectionEditableFields(docContext, sectionId) {
	if (docContext === null || sectionId === null || sectionId === void 0) return null;
	const map = docContext.editableFields.value.sections;
	const key = String(sectionId);
	return key in map ? map[key] ?? null : null;
}
function resolveArticleEditableFields(docContext, articleId) {
	if (docContext === null || articleId === null || articleId === void 0) return null;
	const map = docContext.editableFields.value.articles;
	const key = String(articleId);
	return key in map ? map[key] ?? null : null;
}
function resolveBlockEditableFields(docContext, blockId) {
	if (docContext === null || blockId === null || blockId === void 0) return null;
	const map = docContext.editableFields.value.blocks;
	const key = String(blockId);
	return key in map ? map[key] ?? null : null;
}
function resolveListItemEditableFields(docContext, blockId) {
	if (docContext === null || blockId === null || blockId === void 0) return null;
	const map = docContext.editableFields.value.list_items;
	const key = String(blockId);
	return key in map ? map[key] ?? null : null;
}
function isFieldEditable(editableFields, field) {
	return editableFields === null || editableFields === void 0 || editableFields.includes(field);
}
function filterPayloadByAllowedFields(payload, allowedFields) {
	if (allowedFields === null || allowedFields === void 0) return payload;
	const filtered = {};
	for (const [key, value] of Object.entries(payload)) if (allowedFields.includes(key)) filtered[key] = value;
	return filtered;
}
function hasSectionEditableFields(editableFields, canChangeVariant) {
	if (editableFields === null || editableFields === void 0) return true;
	if ([
		"eyebrow",
		"heading",
		"subheading",
		"icon"
	].some((field) => editableFields.includes(field))) return true;
	return canChangeVariant && editableFields.includes("variant");
}
function hasArticleEditableFields(editableFields, canChangeLayout) {
	if (editableFields === null || editableFields === void 0) return true;
	if ([
		"eyebrow",
		"heading",
		"subheading",
		"icon",
		"variant"
	].some((field) => editableFields.includes(field))) return true;
	return canChangeLayout && editableFields.includes("layout");
}
function canCreateListItem(fields, listItemEditableFields) {
	if (listItemEditableFields === null || listItemEditableFields === void 0 || listItemEditableFields.includes("label")) return (fields.label ?? "").trim() !== "";
	return listItemEditableFields.some((field) => (fields[field] ?? "").trim() !== "");
}
function canEditBlockInSection(docContext, sectionKey) {
	if (!isActiveDraftEditing(docContext) || docContext === null) return false;
	if (docContext.abilities.value["content.block.update"] !== true) return false;
	const doc = docContext.document.value;
	if (doc === null) return false;
	return resolveSectionCapabilities(doc, resolveSectionPolicy(docContext.sectionPolicies.value, sectionKey)).can_edit_content === true;
}
function resolveSectionPolicy(sectionPolicies, sectionKey) {
	if (typeof sectionKey !== "string" || sectionKey === "") return;
	return sectionPolicies[sectionKey];
}
function resolveSectionCapabilities(doc, policy) {
	return policy?.capabilities ?? doc.capabilities;
}
function findSectionById(doc, sectionId) {
	if (doc === null || sectionId === null) return null;
	return doc.sections.find((section) => section.id === sectionId) ?? null;
}
function findArticleById(doc, articleId) {
	if (doc === null || articleId === null) return null;
	for (const section of doc.sections) {
		const match = section.articles.find((article) => article.id === articleId);
		if (match !== void 0) return {
			article: match,
			section
		};
	}
	return null;
}
function canManageSection(doc, policy, abilities, section, editableFields = null) {
	const capabilities = resolveSectionCapabilities(doc, policy);
	const isRepeatable = policy?.is_repeatable === true;
	const minArticles = policy?.min_articles ?? 0;
	const maxArticles = policy?.max_articles ?? null;
	const articleCount = section.articles.length;
	const atMaxArticles = isRepeatable && maxArticles !== null && articleCount >= maxArticles;
	const hasEditableFields = hasSectionEditableFields(editableFields, capabilities.can_change_section_variant === true);
	const canReorder = abilities["content.section.reorder"] === true && doc.capabilities.can_reorder_sections === true;
	const canDelete = abilities["content.section.delete"] === true && doc.capabilities.can_delete_sections === true;
	const canAddSectionArticles = abilities["content.article.create"] === true && capabilities.can_add_articles === true;
	const canStampBase = isRepeatable && canAddSectionArticles;
	const canAddArticle = !isRepeatable && canAddSectionArticles;
	const hasMetadata = Boolean(section.eyebrow?.trim() || section.heading?.trim() || section.subheading?.trim() || section.icon?.trim());
	const isEmptyContainer = section.is_visible && !hasMetadata && !(isRepeatable || canReorder || canDelete || canAddArticle || canStampBase);
	return {
		isRepeatable,
		minArticles,
		maxArticles,
		articleCount,
		atMaxArticles,
		hasEditableFields,
		canEdit: abilities["content.section.update"] === true && capabilities.can_edit_content === true && hasEditableFields,
		canToggleVisibility: abilities["content.section.update"] === true && capabilities.can_edit_content === true && capabilities.can_toggle_visibility !== false,
		canReorder,
		canDelete,
		canStampBase,
		canStamp: canStampBase && !atMaxArticles,
		canAddArticle,
		isEmptyContainer
	};
}
function canManageArticle(doc, policy, abilities, section, article = null, editableFields = null) {
	const capabilities = resolveSectionCapabilities(doc, policy);
	const minArticles = policy?.min_articles ?? 0;
	const canReorder = abilities["content.article.reorder"] === true && capabilities.can_reorder_articles === true;
	const canDeleteBase = abilities["content.article.delete"] === true && capabilities.can_delete_articles === true;
	const hasEditableFields = hasArticleEditableFields(editableFields, capabilities.can_change_article_layout === true);
	const hasMetadata = article !== null && Boolean(article.eyebrow?.trim() || article.heading?.trim() || article.subheading?.trim() || article.icon?.trim());
	const isEmptyContainer = article !== null && article.is_visible && !hasMetadata && !(policy?.is_repeatable === true || canReorder || canDeleteBase);
	return {
		minArticles,
		hasEditableFields,
		canEdit: abilities["content.article.update"] === true && capabilities.can_edit_content === true && hasEditableFields,
		canToggleVisibility: abilities["content.article.update"] === true && capabilities.can_edit_content === true && capabilities.can_toggle_visibility !== false,
		canToggleBlockVisibility: abilities["content.block.update"] === true && capabilities.can_edit_content === true && capabilities.can_toggle_visibility !== false,
		canReorder,
		canDeleteBase,
		canDelete: canDeleteBase && section.articles.length > minArticles,
		canAddBlock: abilities["content.block.create"] === true && capabilities.can_add_blocks === true,
		canReorderBlock: abilities["content.block.reorder"] === true && capabilities.can_reorder_blocks === true,
		canDeleteBlock: abilities["content.block.delete"] === true && capabilities.can_delete_blocks === true,
		canUpdateBlock: abilities["content.block.update"] === true && capabilities.can_edit_content === true,
		isEmptyContainer
	};
}
function allowedBlockTypesForSection(availableTypes, policy, embedsEnabled) {
	const allowed = policy?.capabilities.allowed_block_types ?? null;
	return availableTypes.filter((type) => {
		if (type === "embed" && !embedsEnabled) return false;
		return allowed === null || allowed.includes(type);
	});
}
function allowedOptionsForField(presets, allowed) {
	const base = presets ?? [];
	if (allowed === null || allowed === void 0) return base;
	if (base.length === 0) return allowed;
	return base.filter((option) => allowed.includes(option));
}
function defaultPayloadForBlockType(type, embedProvider = "") {
	if (type === "text") return {
		title: null,
		content: "New text block",
		format: "plain"
	};
	if (type === "list") return {
		title: null,
		intro: null,
		outro: null,
		variant: "bullet"
	};
	if (type === "image") return {
		alt_text: "",
		focal_x: 50,
		focal_y: 50,
		lightbox: false
	};
	if (type === "cta") return {
		label: "Learn more",
		url: "/",
		target: "_self"
	};
	if (type === "embed") return {
		provider: embedProvider.trim(),
		reference: null,
		params: {}
	};
	return {};
}
// resources/js/components/ContentDraftBar.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$21 = {
	key: 0,
	"data-studeo-scope": "",
	"data-content-draft-bar": "",
	class: "studeo-content-editor-bar mb-4 flex flex-wrap items-center justify-between gap-3 rounded-(--studeo-radius-container) border px-4 py-2.5"
};
var _hoisted_2$20 = { class: "flex flex-wrap items-center gap-2" };
var _hoisted_3$18 = { class: "text-xs text-(color:--studeo-color-text-muted)" };
var _hoisted_4$15 = {
	key: 0,
	"data-content-draft-readonly-hint": "",
	class: "text-xs text-(color:--studeo-color-text-muted)"
};
var _hoisted_5$12 = { class: "flex flex-wrap items-center gap-2" };
var _hoisted_6$11 = { class: "text-sm text-(color:--studeo-color-text-muted)" };
// resources/js/components/ContentDraftBar.vue
var ContentDraftBar_default = /* @__PURE__ */ defineComponent({
	__name: "ContentDraftBar",
	setup(__props) {
		const docContext = useContentDocument();
		const busy = ref(false);
		const errorMessage = ref(null);
		const confirmMode = ref(null);
		const documentData = computed(() => docContext?.document.value ?? null);
		const hasDraft = computed(() => docContext?.hasDraft.value ?? false);
		const preview = computed(() => docContext?.preview.value ?? false);
		const abilities = computed(() => docContext?.abilities.value ?? {});
		const canStartDraft = computed(() => !hasDraft.value && abilities.value["content.document.create"] === true);
		const canPublish = computed(() => hasDraft.value && abilities.value["content.document.publish"] === true);
		const canDiscard = computed(() => hasDraft.value && abilities.value["content.document.discard_draft"] === true);
		function resolveError(error) {
			return error instanceof Error ? error.message : "Unable to update draft state.";
		}
		async function startDraft() {
			if (docContext?.client === null || docContext === null || documentData.value === null) return;
			busy.value = true;
			errorMessage.value = null;
			try {
				const refreshed = await docContext.client.startDraft({
					documentable_type: documentData.value.documentable_type,
					documentable_id: documentData.value.documentable_id,
					blueprint_key: documentData.value.blueprint_key
				});
				docContext.applyRefresh(refreshed);
			} catch (error) {
				errorMessage.value = resolveError(error);
			} finally {
				busy.value = false;
			}
		}
		async function confirmDraftAction() {
			if (docContext?.client === null || docContext === null || documentData.value === null || confirmMode.value === null) return;
			const mode = confirmMode.value;
			busy.value = true;
			errorMessage.value = null;
			try {
				const target = {
					documentable_type: documentData.value.documentable_type,
					documentable_id: documentData.value.documentable_id
				};
				const refreshed = mode === "publish" ? await docContext.client.promoteDraft(target) : await docContext.client.discardDraft(target);
				docContext.applyRefresh(refreshed);
				confirmMode.value = null;
			} catch (error) {
				errorMessage.value = resolveError(error);
			} finally {
				busy.value = false;
			}
		}
		return (_ctx, _cache) => {
			return unref(docContext) !== null && unref(docContext).editable.value && documentData.value !== null ? (openBlock(), createElementBlock("div", _hoisted_1$21, [
				createElementVNode("div", _hoisted_2$20, [
					createVNode(unref(StudeoBadge), {
						"data-content-draft-status": "",
						variant: hasDraft.value ? "warning" : "success",
						dot: ""
					}, {
						default: withCtx(() => [createTextVNode(toDisplayString(hasDraft.value ? "Draft" : "Published"), 1)]),
						_: 1
					}, 8, ["variant"]),
					createElementVNode("span", _hoisted_3$18, " v" + toDisplayString(documentData.value.version), 1),
					canStartDraft.value ? (openBlock(), createElementBlock("span", _hoisted_4$15, " Start a draft to edit this page. ")) : createCommentVNode("", true)
				]),
				createElementVNode("div", _hoisted_5$12, [
					canStartDraft.value ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 0,
						"data-content-draft-start": "",
						size: "sm",
						variant: "primary",
						loading: busy.value,
						onClick: startDraft
					}, {
						default: withCtx(() => [..._cache[6] || (_cache[6] = [createTextVNode(" Start Draft ", -1)])]),
						_: 1
					}, 8, ["loading"])) : createCommentVNode("", true),
					hasDraft.value ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 1,
						"data-content-preview-toggle": "",
						size: "sm",
						variant: "secondary",
						disabled: busy.value,
						onClick: _cache[0] || (_cache[0] = ($event) => unref(docContext).togglePreview())
					}, {
						default: withCtx(() => [createTextVNode(toDisplayString(preview.value ? "Exit Preview" : "Preview"), 1)]),
						_: 1
					}, 8, ["disabled"])) : createCommentVNode("", true),
					canPublish.value && !preview.value ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 2,
						"data-content-publish-trigger": "",
						size: "sm",
						variant: "primary",
						disabled: busy.value,
						onClick: _cache[1] || (_cache[1] = ($event) => confirmMode.value = "publish")
					}, {
						default: withCtx(() => [..._cache[7] || (_cache[7] = [createTextVNode(" Publish ", -1)])]),
						_: 1
					}, 8, ["disabled"])) : createCommentVNode("", true),
					canDiscard.value && !preview.value ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 3,
						"data-content-discard-trigger": "",
						size: "sm",
						variant: "danger",
						disabled: busy.value,
						onClick: _cache[2] || (_cache[2] = ($event) => confirmMode.value = "discard")
					}, {
						default: withCtx(() => [..._cache[8] || (_cache[8] = [createTextVNode(" Discard Draft ", -1)])]),
						_: 1
					}, 8, ["disabled"])) : createCommentVNode("", true)
				]),
				errorMessage.value !== null ? (openBlock(), createBlock(unref(StudeoAlert), {
					key: 0,
					"data-content-draft-error": "",
					variant: "danger",
					dismissible: "",
					class: "basis-full",
					onDismiss: _cache[3] || (_cache[3] = ($event) => errorMessage.value = null)
				}, {
					default: withCtx(() => [createTextVNode(toDisplayString(errorMessage.value), 1)]),
					_: 1
				})) : createCommentVNode("", true),
				createVNode(unref(StudeoDialog), {
					open: confirmMode.value !== null,
					size: "sm",
					"onUpdate:open": _cache[5] || (_cache[5] = (open) => {
						if (!open) confirmMode.value = null;
					})
				}, {
					title: withCtx(() => [createTextVNode(toDisplayString(confirmMode.value === "publish" ? "Publish draft changes?" : "Discard draft changes?"), 1)]),
					footer: withCtx(() => [createVNode(unref(StudeoButton), {
						size: "sm",
						variant: "secondary",
						disabled: busy.value,
						onClick: _cache[4] || (_cache[4] = ($event) => confirmMode.value = null)
					}, {
						default: withCtx(() => [..._cache[9] || (_cache[9] = [createTextVNode(" Cancel ", -1)])]),
						_: 1
					}, 8, ["disabled"]), confirmMode.value === "publish" ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 0,
						"data-content-publish-confirm": "",
						size: "sm",
						variant: "primary",
						loading: busy.value,
						onClick: confirmDraftAction
					}, {
						default: withCtx(() => [..._cache[10] || (_cache[10] = [createTextVNode(" Confirm Publish ", -1)])]),
						_: 1
					}, 8, ["loading"])) : (openBlock(), createBlock(unref(StudeoButton), {
						key: 1,
						"data-content-discard-confirm": "",
						size: "sm",
						variant: "danger",
						loading: busy.value,
						onClick: confirmDraftAction
					}, {
						default: withCtx(() => [..._cache[11] || (_cache[11] = [createTextVNode(" Confirm Discard ", -1)])]),
						_: 1
					}, 8, ["loading"]))]),
					default: withCtx(() => [createElementVNode("p", _hoisted_6$11, toDisplayString(confirmMode.value === "publish" ? "Publishing promotes the current draft to the live published document." : "Discarding permanently deletes the current draft and reverts to the published version."), 1)]),
					_: 1
				}, 8, ["open"])
			])) : createCommentVNode("", true);
		};
	}
});
// resources/js/components/ContentFocalPicker.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$20 = {
	"data-studeo-scope": "",
	class: "space-y-3"
};
var _hoisted_2$19 = ["src"];
var _hoisted_3$17 = { class: "grid grid-cols-2 gap-3" };
// resources/js/components/ContentFocalPicker.vue
var ContentFocalPicker_default = /* @__PURE__ */ defineComponent({
	__name: "ContentFocalPicker",
	props: {
		focalX: {},
		focalY: {},
		imageUrl: { default: null },
		disabled: {
			type: Boolean,
			default: false
		},
		allowX: {
			type: Boolean,
			default: true
		},
		allowY: {
			type: Boolean,
			default: true
		}
	},
	emits: ["update:focalX", "update:focalY"],
	setup(__props, { emit: __emit }) {
		const props = __props;
		const emit = __emit;
		const surface = ref(null);
		const dragging = ref(false);
		function clampCoord(value) {
			return Number(Math.max(0, Math.min(100, value)).toFixed(2));
		}
		const currentX = computed(() => clampCoord(props.focalX ?? 50));
		const currentY = computed(() => clampCoord(props.focalY ?? 50));
		const xInput = computed({
			get: () => String(currentX.value),
			set: (val) => {
				const parsed = Number(val);
				if (Number.isFinite(parsed)) emit("update:focalX", clampCoord(parsed));
			}
		});
		const yInput = computed({
			get: () => String(currentY.value),
			set: (val) => {
				const parsed = Number(val);
				if (Number.isFinite(parsed)) emit("update:focalY", clampCoord(parsed));
			}
		});
		function updateFromPointer(event) {
			if (props.disabled || surface.value === null) return;
			const rect = surface.value.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return;
			const nextX = (event.clientX - rect.left) / rect.width * 100;
			const nextY = (event.clientY - rect.top) / rect.height * 100;
			if (props.allowX) emit("update:focalX", clampCoord(nextX));
			if (props.allowY) emit("update:focalY", clampCoord(nextY));
		}
		function onPointerDown(event) {
			if (props.disabled) return;
			dragging.value = true;
			updateFromPointer(event);
		}
		function onPointerMove(event) {
			if (dragging.value) updateFromPointer(event);
		}
		function onPointerUp() {
			dragging.value = false;
		}
		function onKeydown(event) {
			if (props.disabled) return;
			const step = event.shiftKey ? 10 : 1;
			if (event.key === "ArrowLeft" && props.allowX) {
				event.preventDefault();
				emit("update:focalX", clampCoord(currentX.value - step));
			} else if (event.key === "ArrowRight" && props.allowX) {
				event.preventDefault();
				emit("update:focalX", clampCoord(currentX.value + step));
			} else if (event.key === "ArrowUp" && props.allowY) {
				event.preventDefault();
				emit("update:focalY", clampCoord(currentY.value - step));
			} else if (event.key === "ArrowDown" && props.allowY) {
				event.preventDefault();
				emit("update:focalY", clampCoord(currentY.value + step));
			}
		}
		return (_ctx, _cache) => {
			return openBlock(), createElementBlock("div", _hoisted_1$20, [createElementVNode("div", {
				ref_key: "surface",
				ref: surface,
				"data-content-focal-surface": "",
				tabindex: "0",
				role: "application",
				"aria-label": "Focal point picker",
				class: "studeo-content-focal-surface relative h-44 w-full cursor-crosshair overflow-hidden rounded-(--studeo-radius-container) border border-(color:--studeo-color-border-strong) bg-(color:--studeo-color-field) focus-visible:outline-2 focus-visible:outline-(color:--studeo-color-focus-ring)",
				onPointerdown: onPointerDown,
				onPointermove: onPointerMove,
				onPointerup: onPointerUp,
				onPointerleave: onPointerUp,
				onKeydown
			}, [__props.imageUrl ? (openBlock(), createElementBlock("img", {
				key: 0,
				src: __props.imageUrl,
				alt: "Focal preview",
				class: "h-full w-full object-cover select-none",
				style: normalizeStyle({ objectPosition: `${currentX.value}% ${currentY.value}%` }),
				draggable: "false"
			}, null, 12, _hoisted_2$19)) : createCommentVNode("", true), createElementVNode("span", {
				"data-content-focal-marker": "",
				"aria-hidden": "true",
				class: "studeo-content-focal-marker pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-(color:--studeo-color-accent) shadow",
				style: normalizeStyle({
					left: `${currentX.value}%`,
					top: `${currentY.value}%`
				})
			}, null, 4)], 544), createElementVNode("div", _hoisted_3$17, [__props.allowX ? (openBlock(), createBlock(unref(StudeoInput), {
				key: 0,
				modelValue: xInput.value,
				"onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => xInput.value = $event),
				"data-content-focal-x": "",
				type: "number",
				label: "Focal X (%)",
				disabled: __props.disabled
			}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true), __props.allowY ? (openBlock(), createBlock(unref(StudeoInput), {
				key: 1,
				modelValue: yInput.value,
				"onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => yInput.value = $event),
				"data-content-focal-y": "",
				type: "number",
				label: "Focal Y (%)",
				disabled: __props.disabled
			}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true)])]);
		};
	}
});
// resources/js/components/inspector/InspectorImageFields.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$19 = { class: "space-y-4" };
// resources/js/components/inspector/InspectorImageFields.vue
var InspectorImageFields_default = /* @__PURE__ */ defineComponent({
	__name: "InspectorImageFields",
	props: {
		form: {},
		frameOptions: {},
		disabled: {
			type: Boolean,
			default: false
		},
		editableFields: { default: null }
	},
	emits: ["update:form"],
	setup(__props, { emit: __emit }) {
		const props = __props;
		function canField(field) {
			return isFieldEditable(props.editableFields, field);
		}
		const emit = __emit;
		const docContext = useContentDocument();
		const selectedFile = ref(null);
		const uploading = ref(false);
		const uploadError = ref(null);
		const canUpload = computed(() => docContext?.abilities.value["content.media.upload"] === true);
		const mediaRequirement = computed(() => resolveMediaRequirement(docContext, props.form.media_preset));
		const maxBytes = computed(() => mediaRequirement.value.maxBytes);
		const accept = computed(() => mediaRequirement.value.accept);
		function patch(updates) {
			emit("update:form", {
				...props.form,
				...updates
			});
		}
		async function handleFileSelect(value) {
			const file = Array.isArray(value) ? value[0] ?? null : value;
			selectedFile.value = file;
			if (file === null || docContext?.client === null || docContext === null) return;
			uploading.value = true;
			uploadError.value = null;
			try {
				const doc = docContext.document.value;
				const result = await docContext.client.uploadMedia(file, {
					preset: props.form.media_preset || void 0,
					documentable_type: doc?.documentable_type,
					documentable_id: doc?.documentable_id
				});
				patch({
					media_ref: result.media.media_ref,
					media_preset: result.media.preset ?? props.form.media_preset,
					preview_url: result.media.url
				});
			} catch (error) {
				uploadError.value = error instanceof Error ? error.message : "Unable to upload image.";
			} finally {
				uploading.value = false;
			}
		}
		return (_ctx, _cache) => {
			return openBlock(), createElementBlock("div", _hoisted_1$19, [
				canField("media_ref") ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [canUpload.value ? (openBlock(), createBlock(unref(StudeoFileInput), {
					key: 0,
					"model-value": selectedFile.value,
					"data-content-image-upload": "",
					label: "Upload image",
					accept: accept.value,
					"max-size": maxBytes.value,
					disabled: __props.disabled || uploading.value,
					error: uploadError.value ?? void 0,
					"onUpdate:modelValue": handleFileSelect
				}, null, 8, [
					"model-value",
					"accept",
					"max-size",
					"disabled",
					"error"
				])) : (openBlock(), createBlock(unref(StudeoAlert), {
					key: 1,
					variant: "warning"
				}, {
					default: withCtx(() => [..._cache[10] || (_cache[10] = [createTextVNode(" Media uploads are not permitted for your account. ", -1)])]),
					_: 1
				}))], 64)) : createCommentVNode("", true),
				canField("focal_x") || canField("focal_y") ? (openBlock(), createBlock(ContentFocalPicker_default, {
					key: 1,
					"focal-x": __props.form.focal_x,
					"focal-y": __props.form.focal_y,
					"image-url": __props.form.preview_url,
					disabled: __props.disabled,
					"allow-x": canField("focal_x"),
					"allow-y": canField("focal_y"),
					"onUpdate:focalX": _cache[0] || (_cache[0] = (value) => patch({ focal_x: value })),
					"onUpdate:focalY": _cache[1] || (_cache[1] = (value) => patch({ focal_y: value }))
				}, null, 8, [
					"focal-x",
					"focal-y",
					"image-url",
					"disabled",
					"allow-x",
					"allow-y"
				])) : createCommentVNode("", true),
				canField("alt_text") ? (openBlock(), createBlock(unref(StudeoInput), {
					key: 2,
					"model-value": __props.form.alt_text,
					"data-content-image-alt": "",
					label: "Alt text",
					disabled: __props.disabled,
					"onUpdate:modelValue": _cache[2] || (_cache[2] = (value) => patch({ alt_text: value }))
				}, null, 8, ["model-value", "disabled"])) : createCommentVNode("", true),
				canField("title") ? (openBlock(), createBlock(unref(StudeoInput), {
					key: 3,
					"model-value": __props.form.title,
					label: "Title",
					disabled: __props.disabled,
					"onUpdate:modelValue": _cache[3] || (_cache[3] = (value) => patch({ title: value }))
				}, null, 8, ["model-value", "disabled"])) : createCommentVNode("", true),
				canField("caption") ? (openBlock(), createBlock(unref(StudeoInput), {
					key: 4,
					"model-value": __props.form.caption,
					label: "Caption",
					disabled: __props.disabled,
					"onUpdate:modelValue": _cache[4] || (_cache[4] = (value) => patch({ caption: value }))
				}, null, 8, ["model-value", "disabled"])) : createCommentVNode("", true),
				canField("link_url") ? (openBlock(), createBlock(unref(StudeoInput), {
					key: 5,
					"model-value": __props.form.link_url,
					label: "Link URL",
					disabled: __props.disabled,
					"onUpdate:modelValue": _cache[5] || (_cache[5] = (value) => patch({ link_url: value }))
				}, null, 8, ["model-value", "disabled"])) : createCommentVNode("", true),
				canField("media_preset") ? (openBlock(), createBlock(unref(StudeoInput), {
					key: 6,
					"model-value": __props.form.media_preset,
					"data-content-image-preset": "",
					label: "Media preset",
					disabled: __props.disabled,
					"onUpdate:modelValue": _cache[6] || (_cache[6] = (value) => patch({ media_preset: value }))
				}, null, 8, ["model-value", "disabled"])) : createCommentVNode("", true),
				canField("frame") ? (openBlock(), createElementBlock(Fragment, { key: 7 }, [__props.frameOptions.length > 0 ? (openBlock(), createBlock(unref(StudeoSelect), {
					key: 0,
					"model-value": __props.form.frame,
					label: "Frame",
					placeholder: "Default frame",
					options: __props.frameOptions,
					disabled: __props.disabled,
					"onUpdate:modelValue": _cache[7] || (_cache[7] = (value) => patch({ frame: value }))
				}, null, 8, [
					"model-value",
					"options",
					"disabled"
				])) : (openBlock(), createBlock(unref(StudeoInput), {
					key: 1,
					"model-value": __props.form.frame,
					label: "Frame",
					disabled: __props.disabled,
					"onUpdate:modelValue": _cache[8] || (_cache[8] = (value) => patch({ frame: value }))
				}, null, 8, ["model-value", "disabled"]))], 64)) : createCommentVNode("", true),
				canField("lightbox") ? (openBlock(), createBlock(unref(StudeoSwitch), {
					key: 8,
					"model-value": __props.form.lightbox,
					label: "Open in lightbox dialog",
					disabled: __props.disabled,
					"onUpdate:modelValue": _cache[9] || (_cache[9] = (value) => patch({ lightbox: value }))
				}, null, 8, ["model-value", "disabled"])) : createCommentVNode("", true)
			]);
		};
	}
});
// resources/js/composables/listItemTree.ts
function measureSubtreeHeight(item) {
	if (item.children.length === 0) return 0;
	return 1 + Math.max(...item.children.map(measureSubtreeHeight));
}
function flattenListItems(items, maxDepth = 5) {
	const clampedMaxDepth = Math.max(1, maxDepth);
	const result = [];
	function walk(siblings, depth, parentId, grandParentId) {
		const siblingIds = siblings.map((entry) => entry.id);
		siblings.forEach((entry, index) => {
			const previousSiblingId = index > 0 ? siblings[index - 1].id : null;
			const subtreeHeight = measureSubtreeHeight(entry);
			const canIndent = previousSiblingId !== null && depth + 1 + subtreeHeight < clampedMaxDepth;
			result.push({
				item: entry,
				depth,
				parentId,
				grandParentId,
				siblingIds,
				index,
				canMoveUp: index > 0,
				canMoveDown: index < siblings.length - 1,
				canIndent,
				canOutdent: parentId !== null,
				previousSiblingId,
				subtreeHeight
			});
			if (entry.children.length > 0) walk(entry.children, depth + 1, entry.id, parentId);
		});
	}
	walk(items, 0, null, null);
	return result;
}
// resources/js/components/inspector/InspectorListItems.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$18 = { class: "flex items-center justify-between" };
var _hoisted_2$18 = { class: "text-xs text-(color:--studeo-color-text-muted)" };
var _hoisted_3$16 = { class: "space-y-2" };
var _hoisted_4$14 = ["data-content-list-row"];
var _hoisted_5$11 = {
	key: 0,
	class: "flex flex-wrap items-center justify-between gap-2"
};
var _hoisted_6$10 = { class: "min-w-0 flex-1" };
var _hoisted_7$8 = { class: "truncate text-sm font-medium" };
var _hoisted_8$8 = {
	key: 0,
	class: "truncate text-xs text-(color:--studeo-color-text-muted)"
};
var _hoisted_9$5 = { class: "flex flex-wrap items-center gap-1" };
var _hoisted_10$5 = {
	key: 1,
	class: "space-y-2"
};
var _hoisted_11$4 = { class: "flex items-center gap-2" };
var _hoisted_12$4 = {
	key: 1,
	class: "space-y-2 rounded-(--studeo-radius-control) border border-dashed border-(color:--studeo-color-border-strong) p-3"
};
// resources/js/components/inspector/InspectorListItems.vue
var InspectorListItems_default = /* @__PURE__ */ defineComponent({
	__name: "InspectorListItems",
	props: {
		blockId: {},
		items: {},
		editableFields: { default: null },
		hasBlockFields: {
			type: Boolean,
			default: true
		}
	},
	setup(__props) {
		const props = __props;
		const docContext = useContentDocument();
		const busy = ref(false);
		const errorMessage = ref(null);
		const newLabel = ref("");
		const newBody = ref("");
		const newUrl = ref("");
		const newIcon = ref("");
		const editingId = ref(null);
		const editLabel = ref("");
		const editBody = ref("");
		const editUrl = ref("");
		const editIcon = ref("");
		const maxDepth = computed(() => docContext?.listMaxDepth.value ?? 5);
		const flatItems = computed(() => flattenListItems(props.items, maxDepth.value));
		const canEditAnyItemField = computed(() => props.editableFields === null || props.editableFields.length > 0);
		const showNewIconInput = computed(() => props.editableFields !== null && props.editableFields.includes("icon"));
		function canItemField(field) {
			return isFieldEditable(props.editableFields, field);
		}
		function startEdit(item) {
			editingId.value = item.id;
			editLabel.value = item.label ?? "";
			editBody.value = item.body ?? "";
			editUrl.value = item.url ?? "";
			editIcon.value = item.icon ?? "";
			errorMessage.value = null;
		}
		async function runMutation(fn) {
			busy.value = true;
			errorMessage.value = null;
			try {
				await fn();
			} catch (error) {
				errorMessage.value = error instanceof Error ? error.message : "Unable to update list items.";
			} finally {
				busy.value = false;
			}
		}
		async function addRootItem() {
			const rawFields = {
				label: newLabel.value,
				body: newBody.value,
				url: newUrl.value,
				icon: newIcon.value
			};
			if (docContext?.client === null || docContext === null || !canCreateListItem(rawFields, props.editableFields)) return;
			const payload = filterPayloadByAllowedFields({
				label: newLabel.value.trim() || null,
				body: newBody.value.trim() || null,
				url: newUrl.value.trim() || null,
				icon: newIcon.value.trim() || null
			}, props.editableFields);
			await runMutation(async () => {
				const refreshed = await docContext.client.createListItem(props.blockId, payload);
				docContext.applyRefresh(refreshed);
				newLabel.value = "";
				newBody.value = "";
				newUrl.value = "";
				newIcon.value = "";
			});
		}
		async function saveItemEdit(itemId) {
			if (docContext?.client === null || docContext === null) return;
			const payload = filterPayloadByAllowedFields({
				label: editLabel.value.trim() || null,
				body: editBody.value.trim() || null,
				url: editUrl.value.trim() || null,
				icon: editIcon.value.trim() || null
			}, props.editableFields);
			await runMutation(async () => {
				const refreshed = await docContext.client.updateListItem(itemId, payload);
				docContext.applyRefresh(refreshed);
				editingId.value = null;
			});
		}
		async function moveItem(siblingIds, parentId, index, delta) {
			if (docContext?.client === null || docContext === null) return;
			const targetIndex = index + delta;
			if (targetIndex < 0 || targetIndex >= siblingIds.length) return;
			const reordered = [...siblingIds];
			const [moved] = reordered.splice(index, 1);
			reordered.splice(targetIndex, 0, moved);
			await runMutation(async () => {
				const refreshed = await docContext.client.reorderListItems(props.blockId, {
					parent_id: parentId,
					item_ids: reordered
				});
				docContext.applyRefresh(refreshed);
			});
		}
		async function reparentItem(itemId, parentId) {
			if (docContext?.client === null || docContext === null) return;
			await runMutation(async () => {
				const refreshed = await docContext.client.updateListItem(itemId, { parent_id: parentId });
				docContext.applyRefresh(refreshed);
			});
		}
		async function deleteItem(itemId) {
			if (docContext?.client === null || docContext === null) return;
			await runMutation(async () => {
				const refreshed = await docContext.client.deleteListItem(itemId);
				docContext.applyRefresh(refreshed);
			});
		}
		return (_ctx, _cache) => {
			return openBlock(), createElementBlock("div", { class: normalizeClass(["space-y-3", __props.hasBlockFields ? "border-t border-(color:--studeo-color-border) pt-3" : ""]) }, [
				createElementVNode("div", _hoisted_1$18, [_cache[10] || (_cache[10] = createElementVNode("h4", { class: "text-sm font-semibold" }, " List items ", -1)), createElementVNode("span", _hoisted_2$18, " Max depth: " + toDisplayString(maxDepth.value), 1)]),
				errorMessage.value !== null ? (openBlock(), createBlock(unref(StudeoAlert), {
					key: 0,
					variant: "danger",
					dismissible: "",
					onDismiss: _cache[0] || (_cache[0] = ($event) => errorMessage.value = null)
				}, {
					default: withCtx(() => [createTextVNode(toDisplayString(errorMessage.value), 1)]),
					_: 1
				})) : createCommentVNode("", true),
				createElementVNode("div", _hoisted_3$16, [(openBlock(true), createElementBlock(Fragment, null, renderList(flatItems.value, (node) => {
					return openBlock(), createElementBlock("div", {
						key: node.item.id,
						"data-content-list-row": String(node.item.id),
						class: "rounded-(--studeo-radius-control) border border-(color:--studeo-color-border) p-2.5",
						style: normalizeStyle({ marginLeft: `${node.depth * 14}px` })
					}, [editingId.value !== node.item.id ? (openBlock(), createElementBlock("div", _hoisted_5$11, [createElementVNode("div", _hoisted_6$10, [createElementVNode("p", _hoisted_7$8, toDisplayString(node.item.label || node.item.body || `Item #${node.item.id}`), 1), node.item.body && node.item.label ? (openBlock(), createElementBlock("p", _hoisted_8$8, toDisplayString(node.item.body), 1)) : createCommentVNode("", true)]), createElementVNode("div", _hoisted_9$5, [
						createVNode(unref(StudeoButton), {
							"data-content-list-up": String(node.item.id),
							size: "sm",
							variant: "ghost",
							disabled: busy.value || !node.canMoveUp,
							onClick: ($event) => moveItem(node.siblingIds, node.parentId, node.index, -1)
						}, {
							default: withCtx(() => [..._cache[11] || (_cache[11] = [createTextVNode(" Up ", -1)])]),
							_: 1
						}, 8, [
							"data-content-list-up",
							"disabled",
							"onClick"
						]),
						createVNode(unref(StudeoButton), {
							"data-content-list-down": String(node.item.id),
							size: "sm",
							variant: "ghost",
							disabled: busy.value || !node.canMoveDown,
							onClick: ($event) => moveItem(node.siblingIds, node.parentId, node.index, 1)
						}, {
							default: withCtx(() => [..._cache[12] || (_cache[12] = [createTextVNode(" Down ", -1)])]),
							_: 1
						}, 8, [
							"data-content-list-down",
							"disabled",
							"onClick"
						]),
						createVNode(unref(StudeoButton), {
							"data-content-list-indent": String(node.item.id),
							size: "sm",
							variant: "ghost",
							disabled: busy.value || !node.canIndent,
							onClick: ($event) => reparentItem(node.item.id, node.previousSiblingId)
						}, {
							default: withCtx(() => [..._cache[13] || (_cache[13] = [createTextVNode(" Indent ", -1)])]),
							_: 1
						}, 8, [
							"data-content-list-indent",
							"disabled",
							"onClick"
						]),
						createVNode(unref(StudeoButton), {
							"data-content-list-outdent": String(node.item.id),
							size: "sm",
							variant: "ghost",
							disabled: busy.value || !node.canOutdent,
							onClick: ($event) => reparentItem(node.item.id, node.grandParentId)
						}, {
							default: withCtx(() => [..._cache[14] || (_cache[14] = [createTextVNode(" Outdent ", -1)])]),
							_: 1
						}, 8, [
							"data-content-list-outdent",
							"disabled",
							"onClick"
						]),
						canEditAnyItemField.value ? (openBlock(), createBlock(unref(StudeoButton), {
							key: 0,
							"data-content-list-edit": String(node.item.id),
							size: "sm",
							variant: "secondary",
							disabled: busy.value,
							onClick: ($event) => startEdit(node.item)
						}, {
							default: withCtx(() => [..._cache[15] || (_cache[15] = [createTextVNode(" Edit ", -1)])]),
							_: 1
						}, 8, [
							"data-content-list-edit",
							"disabled",
							"onClick"
						])) : createCommentVNode("", true),
						createVNode(unref(StudeoButton), {
							"data-content-list-delete": String(node.item.id),
							size: "sm",
							variant: "danger",
							disabled: busy.value,
							onClick: ($event) => deleteItem(node.item.id)
						}, {
							default: withCtx(() => [..._cache[16] || (_cache[16] = [createTextVNode(" Delete ", -1)])]),
							_: 1
						}, 8, [
							"data-content-list-delete",
							"disabled",
							"onClick"
						])
					])])) : (openBlock(), createElementBlock("div", _hoisted_10$5, [
						canItemField("label") ? (openBlock(), createBlock(unref(StudeoInput), {
							key: 0,
							modelValue: editLabel.value,
							"onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => editLabel.value = $event),
							label: "Label",
							disabled: busy.value
						}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
						canItemField("body") ? (openBlock(), createBlock(unref(StudeoInput), {
							key: 1,
							modelValue: editBody.value,
							"onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => editBody.value = $event),
							label: "Body",
							disabled: busy.value
						}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
						canItemField("url") ? (openBlock(), createBlock(unref(StudeoInput), {
							key: 2,
							modelValue: editUrl.value,
							"onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => editUrl.value = $event),
							label: "URL",
							disabled: busy.value
						}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
						canItemField("icon") ? (openBlock(), createBlock(unref(StudeoInput), {
							key: 3,
							modelValue: editIcon.value,
							"onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => editIcon.value = $event),
							label: "Icon",
							disabled: busy.value
						}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
						createElementVNode("div", _hoisted_11$4, [createVNode(unref(StudeoButton), {
							size: "sm",
							variant: "primary",
							loading: busy.value,
							onClick: ($event) => saveItemEdit(node.item.id)
						}, {
							default: withCtx(() => [..._cache[17] || (_cache[17] = [createTextVNode(" Save item ", -1)])]),
							_: 1
						}, 8, ["loading", "onClick"]), createVNode(unref(StudeoButton), {
							size: "sm",
							variant: "secondary",
							disabled: busy.value,
							onClick: _cache[5] || (_cache[5] = ($event) => editingId.value = null)
						}, {
							default: withCtx(() => [..._cache[18] || (_cache[18] = [createTextVNode(" Cancel ", -1)])]),
							_: 1
						}, 8, ["disabled"])])
					]))], 12, _hoisted_4$14);
				}), 128))]),
				canEditAnyItemField.value ? (openBlock(), createElementBlock("div", _hoisted_12$4, [
					canItemField("label") ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 0,
						modelValue: newLabel.value,
						"onUpdate:modelValue": _cache[6] || (_cache[6] = ($event) => newLabel.value = $event),
						"data-content-list-new-label": "",
						label: "New item label",
						disabled: busy.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					canItemField("body") ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 1,
						modelValue: newBody.value,
						"onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => newBody.value = $event),
						"data-content-list-new-body": "",
						label: "New item body",
						disabled: busy.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					canItemField("url") ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 2,
						modelValue: newUrl.value,
						"onUpdate:modelValue": _cache[8] || (_cache[8] = ($event) => newUrl.value = $event),
						"data-content-list-new-url": "",
						label: "New item URL",
						disabled: busy.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					showNewIconInput.value ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 3,
						modelValue: newIcon.value,
						"onUpdate:modelValue": _cache[9] || (_cache[9] = ($event) => newIcon.value = $event),
						"data-content-list-new-icon": "",
						label: "New item icon",
						disabled: busy.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					createVNode(unref(StudeoButton), {
						"data-content-list-add": "",
						size: "sm",
						variant: "primary",
						loading: busy.value,
						onClick: addRootItem
					}, {
						default: withCtx(() => [..._cache[19] || (_cache[19] = [createTextVNode(" Add item ", -1)])]),
						_: 1
					}, 8, ["loading"])
				])) : createCommentVNode("", true)
			], 2);
		};
	}
});
// resources/js/components/ContentInspectorDrawer.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$17 = ["aria-label"];
var _hoisted_2$17 = { class: "flex items-center justify-between border-b border-(color:--studeo-color-border) px-5 py-4" };
var _hoisted_3$15 = { class: "flex items-center gap-2" };
var _hoisted_4$13 = { class: "flex items-center gap-2" };
var _hoisted_5$10 = { class: "flex-1 space-y-4 overflow-y-auto p-5" };
var _hoisted_6$9 = {
	key: 1,
	class: "space-y-4"
};
var _hoisted_7$7 = {
	key: 3,
	class: "space-y-4"
};
var _hoisted_8$7 = {
	key: 4,
	class: "space-y-4"
};
var _hoisted_9$4 = {
	key: 5,
	class: "space-y-4"
};
var _hoisted_10$4 = {
	key: 3,
	class: "space-y-2"
};
var _hoisted_11$3 = { class: "flex items-center justify-between" };
var _hoisted_12$3 = {
	key: 7,
	class: "space-y-2"
};
var _hoisted_13$3 = { class: "flex items-center justify-end gap-2 border-t border-(color:--studeo-color-border) px-5 py-3" };
// resources/js/components/ContentInspectorDrawer.vue
var ContentInspectorDrawer_default = /* @__PURE__ */ defineComponent({
	__name: "ContentInspectorDrawer",
	setup(__props) {
		const docContext = useContentDocument();
		const renderers = useContentRenderers();
		const activeMatch = computed(() => findBlockById(docContext?.document.value ?? null, docContext?.activeInspectorBlockId.value ?? null));
		const activeBlock = computed(() => activeMatch.value?.block ?? null);
		const editableFields = computed(() => resolveBlockEditableFields(docContext, activeBlock.value?.id));
		const listItemEditableFields = computed(() => resolveListItemEditableFields(docContext, activeBlock.value?.id));
		const hasListBlockFields = computed(() => canField("title") || canField("intro") || canField("variant") || canField("outro"));
		function canField(field) {
			return isFieldEditable(editableFields.value, field);
		}
		const customEditorComponent = computed(() => {
			if (activeBlock.value === null) return null;
			return renderers.blockEditors?.[activeBlock.value.type] ?? null;
		});
		const canSaveBlock = computed(() => activeBlock.value !== null && (customEditorComponent.value !== null || [
			"text",
			"image",
			"list",
			"cta",
			"embed"
		].includes(activeBlock.value.type)));
		const saving = ref(false);
		const errorMessage = ref(null);
		const textForm = ref({
			title: "",
			format: "plain",
			content: ""
		});
		const imageForm = ref({
			media_ref: null,
			media_preset: "",
			preview_url: null,
			alt_text: "",
			title: "",
			caption: "",
			link_url: "",
			focal_x: 50,
			focal_y: 50,
			frame: "",
			lightbox: false
		});
		const listForm = ref({
			title: "",
			intro: "",
			outro: "",
			variant: "bullet"
		});
		const ctaForm = ref({
			label: "",
			url: "/",
			target: "_self",
			variant: "",
			icon: ""
		});
		const embedForm = ref({
			provider: "",
			reference: "",
			params: []
		});
		const customPayload = ref({});
		const listVariantOptions = computed(() => docContext?.presets.value.list_variants ?? [
			"bullet",
			"numbered",
			"key_value",
			"accordion",
			"cards"
		]);
		const imageFrameOptions = computed(() => docContext?.presets.value.image_frames ?? []);
		const ctaVariantOptions = computed(() => docContext?.presets.value.cta_variants ?? []);
		watch(activeBlock, (block) => {
			errorMessage.value = null;
			if (block === null || block.payload === null) return;
			if (block.type === "text") {
				const p = block.payload;
				textForm.value = {
					title: p.title ?? "",
					format: p.format,
					content: p.content
				};
			} else if (block.type === "image") {
				const p = block.payload;
				imageForm.value = {
					media_ref: p.media_ref,
					media_preset: p.media_preset ?? "",
					preview_url: p.media?.url ?? null,
					alt_text: p.alt_text ?? "",
					title: p.title ?? "",
					caption: p.caption ?? "",
					link_url: p.link_url ?? "",
					focal_x: p.focal_x,
					focal_y: p.focal_y,
					frame: p.frame ?? "",
					lightbox: p.lightbox
				};
			} else if (block.type === "list") {
				const p = block.payload;
				listForm.value = {
					title: p.title ?? "",
					intro: p.intro ?? "",
					outro: p.outro ?? "",
					variant: p.variant || "bullet"
				};
			} else if (block.type === "cta") {
				const p = block.payload;
				ctaForm.value = {
					label: p.label,
					url: p.url,
					target: p.target === "_blank" ? "_blank" : "_self",
					variant: p.variant ?? "",
					icon: p.icon ?? ""
				};
			} else if (block.type === "embed") {
				const p = block.payload;
				embedForm.value = {
					provider: p.provider,
					reference: p.reference ?? "",
					params: Object.entries(p.params ?? {}).map(([key, value]) => ({
						key,
						value: value === null || value === void 0 ? "" : String(value)
					}))
				};
			} else customPayload.value = { ...block.payload };
		}, { immediate: true });
		function buildPayload() {
			const block = activeBlock.value;
			if (block === null) return null;
			if (block.type === "text") return filterPayloadByAllowedFields({
				title: textForm.value.title.trim() || null,
				format: textForm.value.format,
				content: textForm.value.content
			}, editableFields.value);
			if (block.type === "image") return filterPayloadByAllowedFields({
				media_ref: imageForm.value.media_ref,
				media_preset: imageForm.value.media_preset.trim() || null,
				alt_text: imageForm.value.alt_text,
				title: imageForm.value.title.trim() || null,
				caption: imageForm.value.caption.trim() || null,
				link_url: imageForm.value.link_url.trim() || null,
				focal_x: imageForm.value.focal_x,
				focal_y: imageForm.value.focal_y,
				frame: imageForm.value.frame.trim() || null,
				lightbox: imageForm.value.lightbox
			}, editableFields.value);
			if (block.type === "list") return filterPayloadByAllowedFields({
				title: listForm.value.title.trim() || null,
				intro: listForm.value.intro.trim() || null,
				outro: listForm.value.outro.trim() || null,
				variant: listForm.value.variant
			}, editableFields.value);
			if (block.type === "cta") return filterPayloadByAllowedFields({
				label: ctaForm.value.label,
				url: ctaForm.value.url,
				target: ctaForm.value.target,
				variant: ctaForm.value.variant.trim() || null,
				icon: ctaForm.value.icon.trim() || null
			}, editableFields.value);
			if (block.type === "embed") {
				const params = {};
				for (const row of embedForm.value.params) if (row.key.trim() !== "") params[row.key.trim()] = row.value;
				return filterPayloadByAllowedFields({
					provider: embedForm.value.provider,
					reference: embedForm.value.reference.trim() || null,
					params
				}, editableFields.value);
			}
			return customPayload.value;
		}
		async function saveBlock() {
			if (activeBlock.value === null || docContext?.client === null || docContext === null) return;
			const payload = buildPayload();
			if (payload === null) return;
			saving.value = true;
			errorMessage.value = null;
			try {
				const refreshed = await docContext.client.updateBlock(activeBlock.value.id, { payload });
				docContext.applyRefresh(refreshed);
				docContext.closeInspector();
			} catch (error) {
				errorMessage.value = error instanceof Error ? error.message : "Unable to save block changes.";
			} finally {
				saving.value = false;
			}
		}
		return (_ctx, _cache) => {
			return activeBlock.value !== null && unref(isActiveDraftEditing)(unref(docContext)) && unref(docContext) !== null ? (openBlock(), createElementBlock("aside", {
				key: 0,
				"data-studeo-scope": "",
				"data-content-inspector-drawer": "",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": `Inspect ${activeBlock.value.type} block`,
				class: "studeo-content-drawer fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-(color:--studeo-color-border) bg-(color:--studeo-color-surface) text-(color:--studeo-color-text) shadow-xl"
			}, [
				createElementVNode("div", _hoisted_2$17, [createElementVNode("div", _hoisted_3$15, [_cache[21] || (_cache[21] = createElementVNode("h3", { class: "text-base font-semibold" }, " Block Inspector ", -1)), createVNode(unref(StudeoBadge), { variant: "accent" }, {
					default: withCtx(() => [createTextVNode(toDisplayString(activeBlock.value.type), 1)]),
					_: 1
				})]), createElementVNode("div", _hoisted_4$13, [canSaveBlock.value ? (openBlock(), createBlock(unref(StudeoButton), {
					key: 0,
					"data-content-inspector-header-save": "",
					size: "sm",
					variant: "primary",
					loading: saving.value,
					onClick: saveBlock
				}, {
					default: withCtx(() => [..._cache[22] || (_cache[22] = [createTextVNode(" Save ", -1)])]),
					_: 1
				}, 8, ["loading"])) : createCommentVNode("", true), createVNode(unref(StudeoButton), {
					"data-content-inspector-close": "",
					size: "sm",
					variant: "ghost",
					onClick: _cache[0] || (_cache[0] = ($event) => unref(docContext).closeInspector())
				}, {
					default: withCtx(() => [..._cache[23] || (_cache[23] = [createTextVNode(" Close ", -1)])]),
					_: 1
				})])]),
				createElementVNode("div", _hoisted_5$10, [errorMessage.value !== null ? (openBlock(), createBlock(unref(StudeoAlert), {
					key: 0,
					"data-content-inspector-error": "",
					variant: "danger",
					dismissible: "",
					onDismiss: _cache[1] || (_cache[1] = ($event) => errorMessage.value = null)
				}, {
					default: withCtx(() => [createTextVNode(toDisplayString(errorMessage.value), 1)]),
					_: 1
				})) : createCommentVNode("", true), activeBlock.value.type === "text" ? (openBlock(), createElementBlock("div", _hoisted_6$9, [
					canField("title") ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 0,
						modelValue: textForm.value.title,
						"onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => textForm.value.title = $event),
						label: "Title",
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					canField("format") ? (openBlock(), createBlock(unref(StudeoSelect), {
						key: 1,
						modelValue: textForm.value.format,
						"onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => textForm.value.format = $event),
						label: "Format",
						options: [
							"plain",
							"markdown",
							"html"
						],
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					canField("content") ? (openBlock(), createBlock(unref(StudeoTextarea), {
						key: 2,
						modelValue: textForm.value.content,
						"onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => textForm.value.content = $event),
						label: "Content",
						rows: 6,
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true)
				])) : activeBlock.value.type === "image" ? (openBlock(), createBlock(InspectorImageFields_default, {
					key: 2,
					form: imageForm.value,
					"frame-options": imageFrameOptions.value,
					"editable-fields": editableFields.value,
					disabled: saving.value,
					"onUpdate:form": _cache[5] || (_cache[5] = ($event) => imageForm.value = $event)
				}, null, 8, [
					"form",
					"frame-options",
					"editable-fields",
					"disabled"
				])) : activeBlock.value.type === "list" ? (openBlock(), createElementBlock("div", _hoisted_7$7, [
					canField("title") ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 0,
						modelValue: listForm.value.title,
						"onUpdate:modelValue": _cache[6] || (_cache[6] = ($event) => listForm.value.title = $event),
						label: "Title",
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					canField("intro") ? (openBlock(), createBlock(unref(StudeoTextarea), {
						key: 1,
						modelValue: listForm.value.intro,
						"onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => listForm.value.intro = $event),
						label: "Intro",
						rows: 2,
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					canField("variant") ? (openBlock(), createBlock(unref(StudeoSelect), {
						key: 2,
						modelValue: listForm.value.variant,
						"onUpdate:modelValue": _cache[8] || (_cache[8] = ($event) => listForm.value.variant = $event),
						label: "Variant",
						options: listVariantOptions.value,
						disabled: saving.value
					}, null, 8, [
						"modelValue",
						"options",
						"disabled"
					])) : createCommentVNode("", true),
					canField("outro") ? (openBlock(), createBlock(unref(StudeoTextarea), {
						key: 3,
						modelValue: listForm.value.outro,
						"onUpdate:modelValue": _cache[9] || (_cache[9] = ($event) => listForm.value.outro = $event),
						label: "Outro",
						rows: 2,
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					createVNode(InspectorListItems_default, {
						"block-id": activeBlock.value.id,
						items: activeBlock.value.payload?.items ?? [],
						"editable-fields": listItemEditableFields.value,
						"has-block-fields": hasListBlockFields.value
					}, null, 8, [
						"block-id",
						"items",
						"editable-fields",
						"has-block-fields"
					])
				])) : activeBlock.value.type === "cta" ? (openBlock(), createElementBlock("div", _hoisted_8$7, [
					canField("label") ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 0,
						modelValue: ctaForm.value.label,
						"onUpdate:modelValue": _cache[10] || (_cache[10] = ($event) => ctaForm.value.label = $event),
						label: "Label",
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					canField("url") ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 1,
						modelValue: ctaForm.value.url,
						"onUpdate:modelValue": _cache[11] || (_cache[11] = ($event) => ctaForm.value.url = $event),
						label: "URL",
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					canField("target") ? (openBlock(), createBlock(unref(StudeoSelect), {
						key: 2,
						modelValue: ctaForm.value.target,
						"onUpdate:modelValue": _cache[12] || (_cache[12] = ($event) => ctaForm.value.target = $event),
						label: "Target",
						options: [{
							value: "_self",
							label: "Same tab (_self)"
						}, {
							value: "_blank",
							label: "New tab (_blank)"
						}],
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					canField("variant") ? (openBlock(), createElementBlock(Fragment, { key: 3 }, [ctaVariantOptions.value.length > 0 ? (openBlock(), createBlock(unref(StudeoSelect), {
						key: 0,
						modelValue: ctaForm.value.variant,
						"onUpdate:modelValue": _cache[13] || (_cache[13] = ($event) => ctaForm.value.variant = $event),
						label: "Variant",
						placeholder: "Default variant",
						options: ctaVariantOptions.value,
						disabled: saving.value
					}, null, 8, [
						"modelValue",
						"options",
						"disabled"
					])) : (openBlock(), createBlock(unref(StudeoInput), {
						key: 1,
						modelValue: ctaForm.value.variant,
						"onUpdate:modelValue": _cache[14] || (_cache[14] = ($event) => ctaForm.value.variant = $event),
						label: "Variant",
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"]))], 64)) : createCommentVNode("", true),
					canField("icon") ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 4,
						modelValue: ctaForm.value.icon,
						"onUpdate:modelValue": _cache[15] || (_cache[15] = ($event) => ctaForm.value.icon = $event),
						label: "Icon",
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true)
				])) : activeBlock.value.type === "embed" ? (openBlock(), createElementBlock("div", _hoisted_9$4, [
					!unref(docContext).embedsEnabled.value ? (openBlock(), createBlock(unref(StudeoAlert), {
						key: 0,
						variant: "warning"
					}, {
						default: withCtx(() => [..._cache[24] || (_cache[24] = [createTextVNode(" Embeds are disabled in configuration. ", -1)])]),
						_: 1
					})) : createCommentVNode("", true),
					canField("provider") ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 1,
						modelValue: embedForm.value.provider,
						"onUpdate:modelValue": _cache[16] || (_cache[16] = ($event) => embedForm.value.provider = $event),
						"data-content-embed-provider-input": "",
						label: "Provider",
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					canField("reference") ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 2,
						modelValue: embedForm.value.reference,
						"onUpdate:modelValue": _cache[17] || (_cache[17] = ($event) => embedForm.value.reference = $event),
						label: "Reference",
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					canField("params") ? (openBlock(), createElementBlock("div", _hoisted_10$4, [createElementVNode("div", _hoisted_11$3, [_cache[26] || (_cache[26] = createElementVNode("span", { class: "text-sm font-medium" }, "Parameters", -1)), createVNode(unref(StudeoButton), {
						size: "sm",
						variant: "secondary",
						disabled: saving.value,
						onClick: _cache[18] || (_cache[18] = ($event) => embedForm.value.params.push({
							key: "",
							value: ""
						}))
					}, {
						default: withCtx(() => [..._cache[25] || (_cache[25] = [createTextVNode(" Add param ", -1)])]),
						_: 1
					}, 8, ["disabled"])]), (openBlock(true), createElementBlock(Fragment, null, renderList(embedForm.value.params, (row, index) => {
						return openBlock(), createElementBlock("div", {
							key: index,
							class: "grid grid-cols-[1fr_1fr_auto] items-end gap-2"
						}, [
							createVNode(unref(StudeoInput), {
								modelValue: row.key,
								"onUpdate:modelValue": ($event) => row.key = $event,
								label: "Key",
								disabled: saving.value
							}, null, 8, [
								"modelValue",
								"onUpdate:modelValue",
								"disabled"
							]),
							createVNode(unref(StudeoInput), {
								modelValue: row.value,
								"onUpdate:modelValue": ($event) => row.value = $event,
								label: "Value",
								disabled: saving.value
							}, null, 8, [
								"modelValue",
								"onUpdate:modelValue",
								"disabled"
							]),
							createVNode(unref(StudeoButton), {
								size: "sm",
								variant: "ghost",
								disabled: saving.value,
								onClick: ($event) => embedForm.value.params.splice(index, 1)
							}, {
								default: withCtx(() => [..._cache[27] || (_cache[27] = [createTextVNode(" Remove ", -1)])]),
								_: 1
							}, 8, ["disabled", "onClick"])
						]);
					}), 128))])) : createCommentVNode("", true)
				])) : customEditorComponent.value !== null ? (openBlock(), createBlock(resolveDynamicComponent(customEditorComponent.value), {
					key: 6,
					modelValue: customPayload.value,
					"onUpdate:modelValue": _cache[19] || (_cache[19] = ($event) => customPayload.value = $event),
					block: activeBlock.value
				}, null, 8, ["modelValue", "block"])) : (openBlock(), createElementBlock("div", _hoisted_12$3, [createVNode(unref(StudeoBadge), { variant: "neutral" }, {
					default: withCtx(() => [createTextVNode(" Read-only custom block: " + toDisplayString(activeBlock.value.type), 1)]),
					_: 1
				}), _cache[28] || (_cache[28] = createElementVNode("p", { class: "text-xs text-(color:--studeo-color-text-muted)" }, " No custom editor component is registered for this block type. ", -1))]))]),
				createElementVNode("div", _hoisted_13$3, [createVNode(unref(StudeoButton), {
					size: "sm",
					variant: "secondary",
					disabled: saving.value,
					onClick: _cache[20] || (_cache[20] = ($event) => unref(docContext).closeInspector())
				}, {
					default: withCtx(() => [..._cache[29] || (_cache[29] = [createTextVNode(" Cancel ", -1)])]),
					_: 1
				}, 8, ["disabled"]), canSaveBlock.value ? (openBlock(), createBlock(unref(StudeoButton), {
					key: 0,
					"data-content-inspector-save": "",
					size: "sm",
					variant: "primary",
					loading: saving.value,
					onClick: saveBlock
				}, {
					default: withCtx(() => [..._cache[30] || (_cache[30] = [createTextVNode(" Save changes ", -1)])]),
					_: 1
				}, 8, ["loading"])) : createCommentVNode("", true)])
			], 8, _hoisted_1$17)) : createCommentVNode("", true);
		};
	}
});
// resources/js/components/ContentCta.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$16 = [
	"href",
	"data-content-block",
	"data-content-variant",
	"data-content-icon",
	"target",
	"rel"
];
var _hoisted_2$16 = {
	key: 0,
	"data-studeo-scope": "",
	class: "ml-2 inline-flex align-middle"
};
// resources/js/components/ContentCta.vue
var ContentCta_default = /* @__PURE__ */ defineComponent({
	__name: "ContentCta",
	props: {
		block: {},
		path: {},
		blockKey: {}
	},
	setup(__props) {
		const props = __props;
		const docContext = useContentDocument();
		const sectionContext = useContentSection();
		const articleContext = useContentArticle();
		const resolvedBlock = computed(() => {
			const candidate = props.block ?? findBlock(docContext?.document.value ?? null, articleContext?.value ?? null, props.path, props.blockKey);
			if (candidate === null || candidate.type !== "cta") return null;
			return !candidate.is_visible && !isActiveDraftEditing(docContext) ? null : candidate;
		});
		const ctaPayload = computed(() => {
			if (resolvedBlock.value === null || resolvedBlock.value.payload === null) return null;
			return resolvedBlock.value.payload;
		});
		const safeHref = computed(() => safeContentUrl(ctaPayload.value?.url ?? null));
		const relValue = computed(() => ctaPayload.value?.target === "_blank" ? "noopener noreferrer" : void 0);
		const canEdit = computed(() => canEditBlockInSection(docContext, sectionContext?.value?.key));
		return (_ctx, _cache) => {
			return resolvedBlock.value !== null && ctaPayload.value !== null && safeHref.value !== null ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [createElementVNode("a", {
				href: safeHref.value,
				"data-content-block": resolvedBlock.value.key ?? String(resolvedBlock.value.id),
				"data-content-block-type": "cta",
				"data-content-variant": ctaPayload.value.variant ?? void 0,
				"data-content-icon": ctaPayload.value.icon ?? void 0,
				target: ctaPayload.value.target ?? void 0,
				rel: relValue.value
			}, toDisplayString(ctaPayload.value.label), 9, _hoisted_1$16), canEdit.value ? (openBlock(), createElementBlock("span", _hoisted_2$16, [createVNode(unref(StudeoButton), {
				"data-content-inspect-trigger": String(resolvedBlock.value.id),
				size: "sm",
				variant: "secondary",
				onClick: _cache[0] || (_cache[0] = ($event) => unref(docContext)?.openInspector(resolvedBlock.value.id))
			}, {
				default: withCtx(() => [..._cache[1] || (_cache[1] = [createTextVNode(" Edit CTA ", -1)])]),
				_: 1
			}, 8, ["data-content-inspect-trigger"])])) : createCommentVNode("", true)], 64)) : createCommentVNode("", true);
		};
	}
});
// resources/js/components/ContentEmbed.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$15 = ["data-content-block", "data-content-embed-provider"];
var _hoisted_2$15 = {
	key: 0,
	"data-studeo-scope": "",
	class: "mt-2"
};
var _hoisted_3$14 = ["data-content-block"];
var _hoisted_4$12 = { class: "text-(color:--studeo-color-text-muted)" };
// resources/js/components/ContentEmbed.vue
var ContentEmbed_default = /* @__PURE__ */ defineComponent({
	__name: "ContentEmbed",
	props: {
		block: {},
		path: {},
		blockKey: {}
	},
	setup(__props) {
		const props = __props;
		const docContext = useContentDocument();
		const sectionContext = useContentSection();
		const articleContext = useContentArticle();
		const renderers = useContentRenderers();
		const resolvedBlock = computed(() => {
			const candidate = props.block ?? findBlock(docContext?.document.value ?? null, articleContext?.value ?? null, props.path, props.blockKey);
			if (candidate === null || candidate.type !== "embed") return null;
			return !candidate.is_visible && !isActiveDraftEditing(docContext) ? null : candidate;
		});
		const embedPayload = computed(() => {
			if (resolvedBlock.value === null || resolvedBlock.value.payload === null) return null;
			return resolvedBlock.value.payload;
		});
		const providerComponent = computed(() => {
			if (!(docContext?.embedsEnabled.value ?? false) || embedPayload.value === null) return null;
			return renderers.embeds?.[embedPayload.value.provider] ?? null;
		});
		const canEdit = computed(() => canEditBlockInSection(docContext, sectionContext?.value?.key));
		return (_ctx, _cache) => {
			return resolvedBlock.value !== null && embedPayload.value !== null && providerComponent.value !== null ? (openBlock(), createElementBlock("div", {
				key: 0,
				"data-content-block": resolvedBlock.value.key ?? String(resolvedBlock.value.id),
				"data-content-block-type": "embed",
				"data-content-embed-provider": embedPayload.value.provider
			}, [(openBlock(), createBlock(resolveDynamicComponent(providerComponent.value), {
				block: resolvedBlock.value,
				embed: embedPayload.value,
				resolved: embedPayload.value.resolved
			}, null, 8, [
				"block",
				"embed",
				"resolved"
			])), canEdit.value ? (openBlock(), createElementBlock("div", _hoisted_2$15, [createVNode(unref(StudeoButton), {
				"data-content-inspect-trigger": String(resolvedBlock.value.id),
				size: "sm",
				variant: "secondary",
				onClick: _cache[0] || (_cache[0] = ($event) => unref(docContext)?.openInspector(resolvedBlock.value.id))
			}, {
				default: withCtx(() => [..._cache[2] || (_cache[2] = [createTextVNode(" Edit embed ", -1)])]),
				_: 1
			}, 8, ["data-content-inspect-trigger"])])) : createCommentVNode("", true)], 8, _hoisted_1$15)) : resolvedBlock.value !== null && embedPayload.value !== null && canEdit.value ? (openBlock(), createElementBlock("div", {
				key: 1,
				"data-content-block": resolvedBlock.value.key ?? String(resolvedBlock.value.id),
				"data-content-block-type": "embed",
				"data-content-embed-placeholder": "",
				"data-studeo-scope": "",
				class: "flex items-center justify-between gap-2 rounded-(--studeo-radius-control) border border-dashed border-(color:--studeo-color-border-strong) p-3 text-sm"
			}, [createElementVNode("span", _hoisted_4$12, " Embed: " + toDisplayString(embedPayload.value.provider || "unconfigured"), 1), createVNode(unref(StudeoButton), {
				"data-content-inspect-trigger": String(resolvedBlock.value.id),
				size: "sm",
				variant: "secondary",
				onClick: _cache[1] || (_cache[1] = ($event) => unref(docContext)?.openInspector(resolvedBlock.value.id))
			}, {
				default: withCtx(() => [..._cache[3] || (_cache[3] = [createTextVNode(" Edit embed ", -1)])]),
				_: 1
			}, 8, ["data-content-inspect-trigger"])], 8, _hoisted_3$14)) : createCommentVNode("", true);
		};
	}
});
// resources/js/components/ContentLightboxDialog.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$14 = ["id", "aria-label"];
var _hoisted_2$14 = { "data-content-lightbox-body": "" };
var _hoisted_3$13 = [
	"src",
	"alt",
	"width",
	"height"
];
var _hoisted_4$11 = { key: 0 };
// resources/js/components/ContentLightboxDialog.vue
var ContentLightboxDialog_default = /* @__PURE__ */ defineComponent({
	__name: "ContentLightboxDialog",
	props: {
		dialogId: {},
		src: {},
		alt: {},
		caption: {},
		width: {},
		height: {}
	},
	setup(__props, { expose: __expose }) {
		const props = __props;
		const dialogRef = ref(null);
		function open() {
			const el = dialogRef.value;
			if (el !== null && !el.open) el.showModal();
		}
		function close() {
			const el = dialogRef.value;
			if (el !== null && el.open) el.close();
		}
		__expose({
			open,
			close
		});
		return (_ctx, _cache) => {
			return openBlock(), createElementBlock("dialog", {
				id: props.dialogId,
				ref_key: "dialogRef",
				ref: dialogRef,
				"data-content-lightbox": "",
				"aria-label": props.alt || "Image preview"
			}, [createElementVNode("div", _hoisted_2$14, [
				createElementVNode("button", {
					type: "button",
					"data-content-lightbox-close": "",
					"aria-label": "Close",
					onClick: close
				}, " × "),
				createElementVNode("img", {
					src: props.src,
					alt: props.alt,
					width: props.width ?? void 0,
					height: props.height ?? void 0
				}, null, 8, _hoisted_3$13),
				props.caption ? (openBlock(), createElementBlock("p", _hoisted_4$11, toDisplayString(props.caption), 1)) : createCommentVNode("", true)
			])], 8, _hoisted_1$14);
		};
	}
});
// resources/js/components/ContentImage.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$13 = ["data-content-block", "data-content-frame"];
var _hoisted_2$13 = ["href", "data-content-lightbox-open"];
var _hoisted_3$12 = [
	"src",
	"alt",
	"srcset",
	"width",
	"height",
	"title"
];
var _hoisted_4$10 = ["href"];
var _hoisted_5$9 = [
	"src",
	"alt",
	"srcset",
	"width",
	"height",
	"title"
];
var _hoisted_6$8 = [
	"src",
	"alt",
	"srcset",
	"width",
	"height",
	"title"
];
var _hoisted_7$6 = { key: 3 };
var _hoisted_8$6 = {
	key: 4,
	"data-studeo-scope": "",
	class: "mt-2"
};
var _hoisted_9$3 = ["data-content-block"];
var _hoisted_10$3 = { class: "text-sm text-(color:--studeo-color-text-muted)" };
// resources/js/components/ContentImage.vue
var ContentImage_default = /* @__PURE__ */ defineComponent({
	__name: "ContentImage",
	props: {
		block: {},
		path: {},
		blockKey: {}
	},
	setup(__props) {
		const props = __props;
		const docContext = useContentDocument();
		const sectionContext = useContentSection();
		const articleContext = useContentArticle();
		const lightboxRef = ref(null);
		const resolvedBlock = computed(() => {
			const candidate = props.block ?? findBlock(docContext?.document.value ?? null, articleContext?.value ?? null, props.path, props.blockKey);
			if (candidate === null || candidate.type !== "image") return null;
			return !candidate.is_visible && !isActiveDraftEditing(docContext) ? null : candidate;
		});
		const imagePayload = computed(() => {
			if (resolvedBlock.value === null || resolvedBlock.value.payload === null) return null;
			return resolvedBlock.value.payload;
		});
		const canEdit = computed(() => canEditBlockInSection(docContext, sectionContext?.value?.key));
		const mediaUrl = computed(() => safeContentUrl(imagePayload.value?.media?.url ?? null));
		const safeLink = computed(() => safeContentUrl(imagePayload.value?.link_url ?? null));
		const objectPosition = computed(() => focalObjectPosition(imagePayload.value?.focal_x, imagePayload.value?.focal_y));
		const lightboxId = computed(() => resolvedBlock.value === null ? "" : `content-lightbox-${resolvedBlock.value.id}`);
		function openLightbox(event) {
			event.preventDefault();
			lightboxRef.value?.open();
		}
		return (_ctx, _cache) => {
			return resolvedBlock.value !== null && imagePayload.value !== null && imagePayload.value.media !== null && mediaUrl.value !== null ? (openBlock(), createElementBlock("figure", {
				key: 0,
				"data-content-block": resolvedBlock.value.key ?? String(resolvedBlock.value.id),
				"data-content-block-type": "image",
				"data-content-frame": imagePayload.value.frame ?? void 0
			}, [
				imagePayload.value.lightbox ? (openBlock(), createElementBlock("a", {
					key: 0,
					href: mediaUrl.value,
					"data-content-lightbox-open": lightboxId.value,
					"aria-haspopup": "dialog",
					onClick: openLightbox
				}, [createElementVNode("img", {
					src: mediaUrl.value,
					alt: imagePayload.value.alt_text,
					srcset: imagePayload.value.media.srcset ?? void 0,
					width: imagePayload.value.media.width ?? void 0,
					height: imagePayload.value.media.height ?? void 0,
					title: imagePayload.value.title ?? void 0,
					style: normalizeStyle(objectPosition.value ? { objectPosition: objectPosition.value } : void 0),
					loading: "lazy"
				}, null, 12, _hoisted_3$12)], 8, _hoisted_2$13)) : safeLink.value !== null ? (openBlock(), createElementBlock("a", {
					key: 1,
					href: safeLink.value
				}, [createElementVNode("img", {
					src: mediaUrl.value,
					alt: imagePayload.value.alt_text,
					srcset: imagePayload.value.media.srcset ?? void 0,
					width: imagePayload.value.media.width ?? void 0,
					height: imagePayload.value.media.height ?? void 0,
					title: imagePayload.value.title ?? void 0,
					style: normalizeStyle(objectPosition.value ? { objectPosition: objectPosition.value } : void 0),
					loading: "lazy"
				}, null, 12, _hoisted_5$9)], 8, _hoisted_4$10)) : (openBlock(), createElementBlock("img", {
					key: 2,
					src: mediaUrl.value,
					alt: imagePayload.value.alt_text,
					srcset: imagePayload.value.media.srcset ?? void 0,
					width: imagePayload.value.media.width ?? void 0,
					height: imagePayload.value.media.height ?? void 0,
					title: imagePayload.value.title ?? void 0,
					style: normalizeStyle(objectPosition.value ? { objectPosition: objectPosition.value } : void 0),
					loading: "lazy"
				}, null, 12, _hoisted_6$8)),
				imagePayload.value.caption ? (openBlock(), createElementBlock("figcaption", _hoisted_7$6, toDisplayString(imagePayload.value.caption), 1)) : createCommentVNode("", true),
				canEdit.value ? (openBlock(), createElementBlock("div", _hoisted_8$6, [createVNode(unref(StudeoButton), {
					"data-content-inspect-trigger": String(resolvedBlock.value.id),
					size: "sm",
					variant: "secondary",
					onClick: _cache[0] || (_cache[0] = ($event) => unref(docContext)?.openInspector(resolvedBlock.value.id))
				}, {
					default: withCtx(() => [..._cache[2] || (_cache[2] = [createTextVNode(" Edit image ", -1)])]),
					_: 1
				}, 8, ["data-content-inspect-trigger"])])) : createCommentVNode("", true),
				imagePayload.value.lightbox ? (openBlock(), createBlock(ContentLightboxDialog_default, {
					key: 5,
					ref_key: "lightboxRef",
					ref: lightboxRef,
					"dialog-id": lightboxId.value,
					src: mediaUrl.value,
					alt: imagePayload.value.alt_text,
					caption: imagePayload.value.caption,
					width: imagePayload.value.media.width,
					height: imagePayload.value.media.height
				}, null, 8, [
					"dialog-id",
					"src",
					"alt",
					"caption",
					"width",
					"height"
				])) : createCommentVNode("", true)
			], 8, _hoisted_1$13)) : resolvedBlock.value !== null && imagePayload.value !== null && canEdit.value ? (openBlock(), createElementBlock("figure", {
				key: 1,
				"data-content-block": resolvedBlock.value.key ?? String(resolvedBlock.value.id),
				"data-content-block-type": "image",
				"data-content-image-placeholder": "",
				"data-studeo-scope": "",
				class: "studeo-content-image-placeholder flex flex-col items-center justify-center gap-2 rounded-(--studeo-radius-container) border border-dashed border-(color:--studeo-color-border-strong) p-6 text-center"
			}, [createElementVNode("p", _hoisted_10$3, " Empty image slot" + toDisplayString(resolvedBlock.value.key ? ` (${resolvedBlock.value.key})` : ""), 1), createVNode(unref(StudeoButton), {
				"data-content-inspect-trigger": String(resolvedBlock.value.id),
				size: "sm",
				variant: "secondary",
				onClick: _cache[1] || (_cache[1] = ($event) => unref(docContext)?.openInspector(resolvedBlock.value.id))
			}, {
				default: withCtx(() => [..._cache[3] || (_cache[3] = [createTextVNode(" Upload or select image ", -1)])]),
				_: 1
			}, 8, ["data-content-inspect-trigger"])], 8, _hoisted_9$3)) : createCommentVNode("", true);
		};
	}
});
// resources/js/components/ContentListItems.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$12 = {
	key: 0,
	"data-content-list-items": "numbered"
};
var _hoisted_2$12 = ["data-content-list-item"];
var _hoisted_3$11 = ["href"];
var _hoisted_4$9 = { key: 1 };
var _hoisted_5$8 = { key: 2 };
var _hoisted_6$7 = {
	key: 1,
	"data-content-list-items": "key_value"
};
var _hoisted_7$5 = ["data-content-list-item"];
var _hoisted_8$5 = { key: 0 };
var _hoisted_9$2 = ["href"];
var _hoisted_10$2 = { key: 1 };
var _hoisted_11$2 = { key: 0 };
var _hoisted_12$2 = {
	key: 2,
	"data-content-list-items": "accordion"
};
var _hoisted_13$2 = ["data-content-list-item"];
var _hoisted_14$1 = { key: 0 };
var _hoisted_15$1 = ["href"];
var _hoisted_16$1 = { key: 1 };
var _hoisted_17$1 = ["data-content-list-items"];
var _hoisted_18 = ["data-content-list-item"];
var _hoisted_19 = ["href"];
var _hoisted_20 = { key: 1 };
var _hoisted_21 = { key: 2 };
// resources/js/components/ContentListItems.vue
var ContentListItems_default = /* @__PURE__ */ defineComponent({
	name: "ContentListItems",
	__name: "ContentListItems",
	props: {
		items: {},
		variant: {}
	},
	setup(__props) {
		return (_ctx, _cache) => {
			const _component_ContentListItems = resolveComponent("ContentListItems", true);
			return __props.variant === "numbered" ? (openBlock(), createElementBlock("ol", _hoisted_1$12, [(openBlock(true), createElementBlock(Fragment, null, renderList(__props.items, (item) => {
				return openBlock(), createElementBlock("li", {
					key: item.id,
					"data-content-list-item": item.id
				}, [
					item.label && unref(safeContentUrl)(item.url) ? (openBlock(), createElementBlock("a", {
						key: 0,
						href: unref(safeContentUrl)(item.url)
					}, toDisplayString(item.label), 9, _hoisted_3$11)) : item.label ? (openBlock(), createElementBlock("span", _hoisted_4$9, toDisplayString(item.label), 1)) : createCommentVNode("", true),
					item.body ? (openBlock(), createElementBlock("p", _hoisted_5$8, toDisplayString(item.body), 1)) : createCommentVNode("", true),
					item.children.length > 0 ? (openBlock(), createBlock(_component_ContentListItems, {
						key: 3,
						items: item.children,
						variant: __props.variant
					}, null, 8, ["items", "variant"])) : createCommentVNode("", true)
				], 8, _hoisted_2$12);
			}), 128))])) : __props.variant === "key_value" ? (openBlock(), createElementBlock("dl", _hoisted_6$7, [(openBlock(true), createElementBlock(Fragment, null, renderList(__props.items, (item) => {
				return openBlock(), createElementBlock("div", {
					key: item.id,
					"data-content-list-item": item.id
				}, [item.label ? (openBlock(), createElementBlock("dt", _hoisted_8$5, [unref(safeContentUrl)(item.url) ? (openBlock(), createElementBlock("a", {
					key: 0,
					href: unref(safeContentUrl)(item.url)
				}, toDisplayString(item.label), 9, _hoisted_9$2)) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [createTextVNode(toDisplayString(item.label), 1)], 64))])) : createCommentVNode("", true), item.body || item.children.length > 0 ? (openBlock(), createElementBlock("dd", _hoisted_10$2, [item.body ? (openBlock(), createElementBlock("p", _hoisted_11$2, toDisplayString(item.body), 1)) : createCommentVNode("", true), item.children.length > 0 ? (openBlock(), createBlock(_component_ContentListItems, {
					key: 1,
					items: item.children,
					variant: "bullet"
				}, null, 8, ["items"])) : createCommentVNode("", true)])) : createCommentVNode("", true)], 8, _hoisted_7$5);
			}), 128))])) : __props.variant === "accordion" ? (openBlock(), createElementBlock("div", _hoisted_12$2, [(openBlock(true), createElementBlock(Fragment, null, renderList(__props.items, (item) => {
				return openBlock(), createElementBlock("details", {
					key: item.id,
					"data-content-list-item": item.id
				}, [
					createElementVNode("summary", null, toDisplayString(item.label ?? ""), 1),
					item.label && unref(safeContentUrl)(item.url) ? (openBlock(), createElementBlock("p", _hoisted_14$1, [createElementVNode("a", { href: unref(safeContentUrl)(item.url) }, toDisplayString(item.label), 9, _hoisted_15$1)])) : createCommentVNode("", true),
					item.body ? (openBlock(), createElementBlock("p", _hoisted_16$1, toDisplayString(item.body), 1)) : createCommentVNode("", true),
					item.children.length > 0 ? (openBlock(), createBlock(_component_ContentListItems, {
						key: 2,
						items: item.children,
						variant: "bullet"
					}, null, 8, ["items"])) : createCommentVNode("", true)
				], 8, _hoisted_13$2);
			}), 128))])) : (openBlock(), createElementBlock("ul", {
				key: 3,
				"data-content-list-items": __props.variant
			}, [(openBlock(true), createElementBlock(Fragment, null, renderList(__props.items, (item) => {
				return openBlock(), createElementBlock("li", {
					key: item.id,
					"data-content-list-item": item.id
				}, [
					item.label && unref(safeContentUrl)(item.url) ? (openBlock(), createElementBlock("a", {
						key: 0,
						href: unref(safeContentUrl)(item.url)
					}, toDisplayString(item.label), 9, _hoisted_19)) : item.label ? (openBlock(), createElementBlock("span", _hoisted_20, toDisplayString(item.label), 1)) : createCommentVNode("", true),
					item.body ? (openBlock(), createElementBlock("p", _hoisted_21, toDisplayString(item.body), 1)) : createCommentVNode("", true),
					item.children.length > 0 ? (openBlock(), createBlock(_component_ContentListItems, {
						key: 3,
						items: item.children,
						variant: __props.variant
					}, null, 8, ["items", "variant"])) : createCommentVNode("", true)
				], 8, _hoisted_18);
			}), 128))], 8, _hoisted_17$1));
		};
	}
});
// resources/js/components/ContentList.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$11 = ["data-content-block", "data-content-variant"];
var _hoisted_2$11 = {
	key: 0,
	"data-content-list-title": ""
};
var _hoisted_3$10 = {
	key: 1,
	"data-content-list-intro": ""
};
var _hoisted_4$8 = {
	key: 3,
	"data-content-list-outro": ""
};
var _hoisted_5$7 = {
	key: 4,
	"data-studeo-scope": "",
	class: "mt-2"
};
// resources/js/components/ContentList.vue
var ContentList_default = /* @__PURE__ */ defineComponent({
	__name: "ContentList",
	props: {
		block: {},
		path: {},
		blockKey: {}
	},
	setup(__props) {
		const props = __props;
		const docContext = useContentDocument();
		const sectionContext = useContentSection();
		const articleContext = useContentArticle();
		const resolvedBlock = computed(() => {
			const candidate = props.block ?? findBlock(docContext?.document.value ?? null, articleContext?.value ?? null, props.path, props.blockKey);
			if (candidate === null || candidate.type !== "list") return null;
			return !candidate.is_visible && !isActiveDraftEditing(docContext) ? null : candidate;
		});
		const listPayload = computed(() => {
			if (resolvedBlock.value === null || resolvedBlock.value.payload === null) return null;
			return resolvedBlock.value.payload;
		});
		const variant = computed(() => normalizeListVariant(listPayload.value?.variant));
		const canEdit = computed(() => canEditBlockInSection(docContext, sectionContext?.value?.key));
		return (_ctx, _cache) => {
			return resolvedBlock.value !== null && listPayload.value !== null ? (openBlock(), createElementBlock("div", {
				key: 0,
				"data-content-block": resolvedBlock.value.key ?? String(resolvedBlock.value.id),
				"data-content-block-type": "list",
				"data-content-variant": variant.value
			}, [
				listPayload.value.title ? (openBlock(), createElementBlock("h3", _hoisted_2$11, toDisplayString(listPayload.value.title), 1)) : createCommentVNode("", true),
				listPayload.value.intro ? (openBlock(), createElementBlock("p", _hoisted_3$10, toDisplayString(listPayload.value.intro), 1)) : createCommentVNode("", true),
				listPayload.value.items.length > 0 ? (openBlock(), createBlock(ContentListItems_default, {
					key: 2,
					items: listPayload.value.items,
					variant: variant.value
				}, null, 8, ["items", "variant"])) : createCommentVNode("", true),
				listPayload.value.outro ? (openBlock(), createElementBlock("p", _hoisted_4$8, toDisplayString(listPayload.value.outro), 1)) : createCommentVNode("", true),
				canEdit.value ? (openBlock(), createElementBlock("div", _hoisted_5$7, [createVNode(unref(StudeoButton), {
					"data-content-inspect-trigger": String(resolvedBlock.value.id),
					size: "sm",
					variant: "secondary",
					onClick: _cache[0] || (_cache[0] = ($event) => unref(docContext)?.openInspector(resolvedBlock.value.id))
				}, {
					default: withCtx(() => [..._cache[1] || (_cache[1] = [createTextVNode(" Edit list ", -1)])]),
					_: 1
				}, 8, ["data-content-inspect-trigger"])])) : createCommentVNode("", true)
			], 8, _hoisted_1$11)) : createCommentVNode("", true);
		};
	}
});
// resources/js/components/ContentSanitizedHtml.ts
/**
* Renders pre-sanitized HTML generated server-side by studeo/content.
*/
var ContentSanitizedHtml_default = defineComponent({
	name: "ContentSanitizedHtml",
	props: { html: {
		type: String,
		required: true
	} },
	setup(props) {
		return () => h("div", {
			"data-content-text-body": "",
			innerHTML: props.html
		});
	}
});
// resources/js/components/ContentInlineText.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$10 = ["data-content-block"];
var _hoisted_2$10 = {
	key: 0,
	"data-content-text-title": ""
};
var _hoisted_3$9 = {
	key: 1,
	class: "group relative"
};
var _hoisted_4$7 = {
	key: 0,
	"data-content-text-body": ""
};
var _hoisted_5$6 = {
	key: 2,
	"data-studeo-scope": "",
	class: "mt-2 flex flex-wrap items-center gap-2"
};
var _hoisted_6$6 = ["data-content-inline-input"];
var _hoisted_7$4 = { class: "flex flex-wrap items-center justify-between gap-2" };
var _hoisted_8$4 = { class: "flex items-center gap-2" };
// resources/js/components/ContentInlineText.vue
var ContentInlineText_default = /* @__PURE__ */ defineComponent({
	__name: "ContentInlineText",
	props: {
		block: {},
		payload: {}
	},
	setup(__props) {
		const props = __props;
		const docContext = useContentDocument();
		const editing = ref(false);
		const draftContent = ref(props.payload.content);
		const saving = ref(false);
		const errorMessage = ref(null);
		const editableFields = computed(() => resolveBlockEditableFields(docContext, props.block.id));
		const canEditContent = computed(() => isFieldEditable(editableFields.value, "content"));
		const hasInspectableFields = computed(() => editableFields.value === null || editableFields.value.length > 0);
		const canInspectOtherFields = computed(() => isFieldEditable(editableFields.value, "title") || isFieldEditable(editableFields.value, "format"));
		watch(() => props.payload.content, (nextValue) => {
			if (!editing.value) draftContent.value = nextValue;
		});
		function beginEditing() {
			if (!canEditContent.value) return;
			draftContent.value = props.payload.content;
			errorMessage.value = null;
			editing.value = true;
		}
		function cancelEditing() {
			draftContent.value = props.payload.content;
			errorMessage.value = null;
			editing.value = false;
		}
		async function saveInline() {
			if (docContext?.client === null || docContext === null) return;
			saving.value = true;
			errorMessage.value = null;
			try {
				const refreshed = await docContext.client.updateBlock(props.block.id, { payload: { content: draftContent.value } });
				docContext.applyRefresh(refreshed);
				editing.value = false;
			} catch (error) {
				errorMessage.value = error instanceof Error ? error.message : "Unable to save text block.";
			} finally {
				saving.value = false;
			}
		}
		function onKeydown(event) {
			if (event.key === "Escape") {
				event.preventDefault();
				cancelEditing();
				return;
			}
			if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
				event.preventDefault();
				saveInline();
			}
		}
		return (_ctx, _cache) => {
			return openBlock(), createElementBlock("div", {
				"data-content-block": __props.block.key ?? String(__props.block.id),
				"data-content-block-type": "text"
			}, [__props.payload.title ? (openBlock(), createElementBlock("h3", _hoisted_2$10, toDisplayString(__props.payload.title), 1)) : createCommentVNode("", true), !editing.value ? (openBlock(), createElementBlock("div", _hoisted_3$9, [__props.payload.format === "plain" ? (openBlock(), createElementBlock("p", _hoisted_4$7, toDisplayString(__props.payload.content), 1)) : (openBlock(), createBlock(unref(ContentSanitizedHtml_default), {
				key: 1,
				html: __props.payload.rendered_html
			}, null, 8, ["html"])), canEditContent.value || hasInspectableFields.value ? (openBlock(), createElementBlock("div", _hoisted_5$6, [canEditContent.value ? (openBlock(), createBlock(unref(StudeoButton), {
				key: 0,
				"data-content-inline-trigger": String(__props.block.id),
				size: "sm",
				variant: "secondary",
				onClick: beginEditing
			}, {
				default: withCtx(() => [..._cache[4] || (_cache[4] = [createTextVNode(" Edit text ", -1)])]),
				_: 1
			}, 8, ["data-content-inline-trigger"])) : createCommentVNode("", true), hasInspectableFields.value ? (openBlock(), createBlock(unref(StudeoButton), {
				key: 1,
				"data-content-inspect-trigger": String(__props.block.id),
				size: "sm",
				variant: "ghost",
				onClick: _cache[0] || (_cache[0] = ($event) => unref(docContext)?.openInspector(__props.block.id))
			}, {
				default: withCtx(() => [..._cache[5] || (_cache[5] = [createTextVNode(" Inspect ", -1)])]),
				_: 1
			}, 8, ["data-content-inspect-trigger"])) : createCommentVNode("", true)])) : createCommentVNode("", true)])) : (openBlock(), createElementBlock("div", {
				key: 2,
				"data-studeo-scope": "",
				"data-content-inline-input": String(__props.block.id),
				class: "space-y-2 rounded-(--studeo-radius-container) border border-(color:--studeo-color-border) bg-(color:--studeo-color-surface) p-3",
				onKeydown
			}, [
				createVNode(unref(StudeoTextarea), {
					modelValue: draftContent.value,
					"onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => draftContent.value = $event),
					rows: 4,
					label: "Content",
					disabled: saving.value
				}, null, 8, ["modelValue", "disabled"]),
				errorMessage.value !== null ? (openBlock(), createBlock(unref(StudeoAlert), {
					key: 0,
					variant: "danger",
					dismissible: "",
					onDismiss: _cache[2] || (_cache[2] = ($event) => errorMessage.value = null)
				}, {
					default: withCtx(() => [createTextVNode(toDisplayString(errorMessage.value), 1)]),
					_: 1
				})) : createCommentVNode("", true),
				createElementVNode("div", _hoisted_7$4, [createElementVNode("div", _hoisted_8$4, [createVNode(unref(StudeoButton), {
					"data-content-inline-save": String(__props.block.id),
					size: "sm",
					variant: "primary",
					loading: saving.value,
					onClick: saveInline
				}, {
					default: withCtx(() => [..._cache[6] || (_cache[6] = [createTextVNode(" Save ", -1)])]),
					_: 1
				}, 8, ["data-content-inline-save", "loading"]), createVNode(unref(StudeoButton), {
					"data-content-inline-cancel": String(__props.block.id),
					size: "sm",
					variant: "secondary",
					disabled: saving.value,
					onClick: cancelEditing
				}, {
					default: withCtx(() => [..._cache[7] || (_cache[7] = [createTextVNode(" Cancel ", -1)])]),
					_: 1
				}, 8, ["data-content-inline-cancel", "disabled"])]), canInspectOtherFields.value ? (openBlock(), createBlock(unref(StudeoButton), {
					key: 0,
					"data-content-inspect-trigger": String(__props.block.id),
					size: "sm",
					variant: "ghost",
					disabled: saving.value,
					onClick: _cache[3] || (_cache[3] = ($event) => unref(docContext)?.openInspector(__props.block.id))
				}, {
					default: withCtx(() => [..._cache[8] || (_cache[8] = [createTextVNode(" Edit title & format ", -1)])]),
					_: 1
				}, 8, ["data-content-inspect-trigger", "disabled"])) : createCommentVNode("", true)])
			], 40, _hoisted_6$6))], 8, _hoisted_1$10);
		};
	}
});
// resources/js/components/ContentText.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$9 = ["data-content-block"];
var _hoisted_2$9 = {
	key: 0,
	"data-content-text-title": ""
};
var _hoisted_3$8 = {
	key: 1,
	"data-content-text-body": ""
};
// resources/js/components/ContentText.vue
var ContentText_default = /* @__PURE__ */ defineComponent({
	__name: "ContentText",
	props: {
		block: {},
		path: {},
		blockKey: {}
	},
	setup(__props) {
		const props = __props;
		const docContext = useContentDocument();
		const sectionContext = useContentSection();
		const articleContext = useContentArticle();
		const resolvedBlock = computed(() => {
			const candidate = props.block ?? findBlock(docContext?.document.value ?? null, articleContext?.value ?? null, props.path, props.blockKey);
			if (candidate === null || candidate.type !== "text") return null;
			return !candidate.is_visible && !isActiveDraftEditing(docContext) ? null : candidate;
		});
		const textPayload = computed(() => {
			if (resolvedBlock.value === null || resolvedBlock.value.payload === null) return null;
			return resolvedBlock.value.payload;
		});
		const canEdit = computed(() => canEditBlockInSection(docContext, sectionContext?.value?.key));
		return (_ctx, _cache) => {
			return resolvedBlock.value !== null && textPayload.value !== null ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [canEdit.value ? (openBlock(), createBlock(ContentInlineText_default, {
				key: 0,
				block: resolvedBlock.value,
				payload: textPayload.value
			}, null, 8, ["block", "payload"])) : (openBlock(), createElementBlock("div", {
				key: 1,
				"data-content-block": resolvedBlock.value.key ?? String(resolvedBlock.value.id),
				"data-content-block-type": "text"
			}, [textPayload.value.title ? (openBlock(), createElementBlock("h3", _hoisted_2$9, toDisplayString(textPayload.value.title), 1)) : createCommentVNode("", true), textPayload.value.format === "plain" ? (openBlock(), createElementBlock("p", _hoisted_3$8, toDisplayString(textPayload.value.content), 1)) : (openBlock(), createBlock(unref(ContentSanitizedHtml_default), {
				key: 2,
				html: textPayload.value.rendered_html
			}, null, 8, ["html"]))], 8, _hoisted_1$9))], 64)) : createCommentVNode("", true);
		};
	}
});
// resources/js/components/ContentBlock.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$8 = ["data-content-block", "data-content-block-type"];
var _hoisted_2$8 = {
	key: 0,
	"data-studeo-scope": "",
	class: "mt-2"
};
var _hoisted_3$7 = ["data-content-block", "data-content-block-type"];
// resources/js/components/ContentBlock.vue
var ContentBlock_default = /* @__PURE__ */ defineComponent({
	__name: "ContentBlock",
	props: {
		block: {},
		path: {},
		blockKey: {}
	},
	setup(__props) {
		const props = __props;
		const docContext = useContentDocument();
		const sectionContext = useContentSection();
		const articleContext = useContentArticle();
		const renderers = useContentRenderers();
		const resolvedBlock = computed(() => {
			const candidate = props.block ?? findBlock(docContext?.document.value ?? null, articleContext?.value ?? null, props.path, props.blockKey);
			if (candidate === null) return null;
			if (!candidate.is_visible && !isActiveDraftEditing(docContext)) return null;
			return candidate;
		});
		const customComponent = computed(() => {
			if (resolvedBlock.value === null) return null;
			return renderers.blocks?.[resolvedBlock.value.type] ?? null;
		});
		const canEdit = computed(() => canEditBlockInSection(docContext, sectionContext?.value?.key));
		return (_ctx, _cache) => {
			return resolvedBlock.value !== null ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [resolvedBlock.value.type === "text" ? (openBlock(), createBlock(ContentText_default, {
				key: 0,
				block: resolvedBlock.value
			}, null, 8, ["block"])) : resolvedBlock.value.type === "list" ? (openBlock(), createBlock(ContentList_default, {
				key: 1,
				block: resolvedBlock.value
			}, null, 8, ["block"])) : resolvedBlock.value.type === "image" ? (openBlock(), createBlock(ContentImage_default, {
				key: 2,
				block: resolvedBlock.value
			}, null, 8, ["block"])) : resolvedBlock.value.type === "cta" ? (openBlock(), createBlock(ContentCta_default, {
				key: 3,
				block: resolvedBlock.value
			}, null, 8, ["block"])) : resolvedBlock.value.type === "embed" ? (openBlock(), createBlock(ContentEmbed_default, {
				key: 4,
				block: resolvedBlock.value
			}, null, 8, ["block"])) : customComponent.value !== null ? (openBlock(), createElementBlock("div", {
				key: 5,
				"data-content-block": resolvedBlock.value.key ?? String(resolvedBlock.value.id),
				"data-content-block-type": resolvedBlock.value.type
			}, [(openBlock(), createBlock(resolveDynamicComponent(customComponent.value), {
				block: resolvedBlock.value,
				payload: resolvedBlock.value.payload
			}, null, 8, ["block", "payload"])), canEdit.value ? (openBlock(), createElementBlock("div", _hoisted_2$8, [createVNode(unref(StudeoButton), {
				"data-content-inspect-trigger": String(resolvedBlock.value.id),
				size: "sm",
				variant: "secondary",
				onClick: _cache[0] || (_cache[0] = ($event) => unref(docContext)?.openInspector(resolvedBlock.value.id))
			}, {
				default: withCtx(() => [createTextVNode(" Inspect " + toDisplayString(resolvedBlock.value.type), 1)]),
				_: 1
			}, 8, ["data-content-inspect-trigger"])])) : createCommentVNode("", true)], 8, _hoisted_1$8)) : canEdit.value ? (openBlock(), createElementBlock("div", {
				key: 6,
				"data-content-block": resolvedBlock.value.key ?? String(resolvedBlock.value.id),
				"data-content-block-type": resolvedBlock.value.type,
				"data-content-custom-placeholder": "",
				"data-studeo-scope": "",
				class: "flex items-center justify-between gap-2 rounded-(--studeo-radius-control) border border-dashed border-(color:--studeo-color-border-strong) p-3 text-sm"
			}, [createVNode(unref(StudeoBadge), { variant: "neutral" }, {
				default: withCtx(() => [createTextVNode(" Custom block: " + toDisplayString(resolvedBlock.value.type), 1)]),
				_: 1
			}), createVNode(unref(StudeoButton), {
				"data-content-inspect-trigger": String(resolvedBlock.value.id),
				size: "sm",
				variant: "secondary",
				onClick: _cache[1] || (_cache[1] = ($event) => unref(docContext)?.openInspector(resolvedBlock.value.id))
			}, {
				default: withCtx(() => [createTextVNode(" Inspect " + toDisplayString(resolvedBlock.value.type), 1)]),
				_: 1
			}, 8, ["data-content-inspect-trigger"])], 8, _hoisted_3$7)) : createCommentVNode("", true)], 64)) : createCommentVNode("", true);
		};
	}
});
// resources/js/components/ContentSlot.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$7 = ["data-content-slot"];
var _hoisted_2$7 = ["data-content-hidden"];
var _hoisted_3$6 = {
	key: 0,
	"data-studeo-scope": "",
	"data-content-block-controls": "",
	class: "studeo-content-structural-bar flex flex-wrap items-center justify-between gap-2 rounded-(--studeo-radius-control) border px-2.5 py-1 text-xs"
};
var _hoisted_4$6 = { class: "flex items-center gap-1.5" };
var _hoisted_5$5 = { class: "flex flex-wrap items-center gap-1" };
var _hoisted_6$5 = {
	key: 2,
	"data-studeo-scope": "",
	"data-content-add-block-bar": "",
	class: "mt-3 flex flex-wrap items-end gap-2 rounded-(--studeo-radius-control) border border-dashed border-(color:--studeo-color-border-strong) p-2.5"
};
// resources/js/components/ContentSlot.vue
var ContentSlot_default = /* @__PURE__ */ defineComponent({
	__name: "ContentSlot",
	props: {
		name: { default: "default" },
		articlePath: { default: null },
		path: { default: null },
		article: { default: null }
	},
	setup(__props) {
		const props = __props;
		const docContext = useContentDocument();
		const sectionContext = useContentSection();
		const activeArticle = useContentArticle();
		const busy = ref(false);
		const confirmingBlockId = ref(null);
		const errorMessage = ref(null);
		const selectedBlockType = ref("");
		const embedProvider = ref("");
		const isEditable = computed(() => isActiveDraftEditing(docContext));
		const targetArticle = computed(() => {
			if (props.article !== null) return props.article;
			const explicitPath = props.articlePath ?? props.path;
			if (typeof explicitPath === "string" && explicitPath !== "") return findArticle(docContext?.document.value ?? null, null, explicitPath, null);
			return activeArticle?.value ?? null;
		});
		const parentSection = computed(() => {
			const doc = docContext?.document.value;
			const art = targetArticle.value;
			if (sectionContext?.value !== null && sectionContext?.value !== void 0) return sectionContext.value;
			if (doc === null || doc === void 0 || art === null) return null;
			return doc.sections.find((sec) => sec.articles.some((candidate) => candidate.id === art.id)) ?? null;
		});
		const sectionPolicy = computed(() => resolveSectionPolicy(docContext?.sectionPolicies.value ?? {}, parentSection.value?.key));
		const manage = computed(() => {
			const doc = docContext?.document.value ?? null;
			const sec = parentSection.value;
			if (doc === null || sec === null || docContext === null) return null;
			return canManageArticle(doc, sectionPolicy.value, docContext.abilities.value, sec);
		});
		const allowedTypes = computed(() => allowedBlockTypesForSection(docContext?.blockTypes.value ?? [
			"text",
			"list",
			"image",
			"cta",
			"embed"
		], sectionPolicy.value, docContext?.embedsEnabled.value ?? false));
		watch(allowedTypes, (types) => {
			if (types.length > 0 && !types.includes(selectedBlockType.value)) selectedBlockType.value = types[0];
		}, { immediate: true });
		const blocks = computed(() => findBlocksInSlot(targetArticle.value, props.name, isEditable.value));
		const showAddBar = computed(() => isEditable.value && (manage.value?.canAddBlock ?? false) && allowedTypes.value.length > 0);
		const hasBlockStripActions = computed(() => Boolean(manage.value?.canToggleBlockVisibility || manage.value?.canReorderBlock || manage.value?.canDeleteBlock));
		const showBlockStrip = computed(() => isEditable.value && manage.value !== null && hasBlockStripActions.value);
		async function runMutation(action) {
			busy.value = true;
			errorMessage.value = null;
			try {
				await action();
			} catch (error) {
				errorMessage.value = error instanceof Error ? error.message : "Unable to update block.";
			} finally {
				busy.value = false;
			}
		}
		async function addBlock() {
			if (docContext?.client === null || docContext === null || targetArticle.value === null || selectedBlockType.value === "") return;
			const type = selectedBlockType.value;
			const payload = defaultPayloadForBlockType(type, embedProvider.value);
			await runMutation(async () => {
				const refreshed = await docContext.client.createBlock(targetArticle.value.id, {
					type,
					slot: props.name,
					payload
				});
				docContext.applyRefresh(refreshed);
			});
		}
		async function toggleBlockVisibility(block) {
			if (docContext?.client === null || docContext === null) return;
			await runMutation(async () => {
				const refreshed = await docContext.client.updateBlock(block.id, { is_visible: !block.is_visible });
				docContext.applyRefresh(refreshed);
			});
		}
		async function moveBlock(index, direction) {
			if (docContext?.client === null || docContext === null || targetArticle.value === null) return;
			const list = blocks.value;
			const target = index + direction;
			if (index < 0 || target < 0 || target >= list.length) return;
			const ids = list.map((item) => item.id);
			const [moved] = ids.splice(index, 1);
			ids.splice(target, 0, moved);
			await runMutation(async () => {
				const refreshed = await docContext.client.reorderBlocks(targetArticle.value.id, {
					slot: props.name,
					block_ids: ids
				});
				docContext.applyRefresh(refreshed);
			});
		}
		async function deleteBlock(blockId) {
			if (docContext?.client === null || docContext === null) return;
			await runMutation(async () => {
				const refreshed = await docContext.client.deleteBlock(blockId);
				confirmingBlockId.value = null;
				docContext.applyRefresh(refreshed);
			});
		}
		return (_ctx, _cache) => {
			return blocks.value.length > 0 || showAddBar.value ? (openBlock(), createElementBlock("div", {
				key: 0,
				"data-content-slot": __props.name
			}, [isEditable.value ? (openBlock(true), createElementBlock(Fragment, { key: 0 }, renderList(blocks.value, (block, index) => {
				return openBlock(), createElementBlock("div", {
					key: block.id,
					"data-content-block-item": "",
					"data-content-hidden": !block.is_visible ? "true" : void 0,
					class: "space-y-1.5"
				}, [showBlockStrip.value || !block.is_visible ? (openBlock(), createElementBlock("div", _hoisted_3$6, [createElementVNode("div", _hoisted_4$6, [createVNode(unref(StudeoBadge), {
					variant: "neutral",
					size: "sm"
				}, {
					default: withCtx(() => [createTextVNode(toDisplayString(block.type), 1)]),
					_: 2
				}, 1024), !block.is_visible ? (openBlock(), createBlock(unref(StudeoBadge), {
					key: 0,
					"data-content-block-hidden-badge": "",
					variant: "warning",
					size: "sm"
				}, {
					default: withCtx(() => [..._cache[4] || (_cache[4] = [createTextVNode(" Hidden ", -1)])]),
					_: 1
				})) : createCommentVNode("", true)]), createElementVNode("div", _hoisted_5$5, [
					manage.value?.canToggleBlockVisibility ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 0,
						"data-content-toggle-block-visibility": "",
						size: "sm",
						variant: "ghost",
						disabled: busy.value,
						onClick: ($event) => toggleBlockVisibility(block)
					}, {
						default: withCtx(() => [createTextVNode(toDisplayString(block.is_visible ? "Hide" : "Show"), 1)]),
						_: 2
					}, 1032, ["disabled", "onClick"])) : createCommentVNode("", true),
					manage.value?.canReorderBlock ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 1,
						"data-content-block-move-up": "",
						size: "sm",
						variant: "ghost",
						disabled: busy.value || index === 0,
						onClick: ($event) => moveBlock(index, -1)
					}, {
						default: withCtx(() => [..._cache[5] || (_cache[5] = [createTextVNode(" Up ", -1)])]),
						_: 1
					}, 8, ["disabled", "onClick"])) : createCommentVNode("", true),
					manage.value?.canReorderBlock ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 2,
						"data-content-block-move-down": "",
						size: "sm",
						variant: "ghost",
						disabled: busy.value || index === blocks.value.length - 1,
						onClick: ($event) => moveBlock(index, 1)
					}, {
						default: withCtx(() => [..._cache[6] || (_cache[6] = [createTextVNode(" Down ", -1)])]),
						_: 1
					}, 8, ["disabled", "onClick"])) : createCommentVNode("", true),
					manage.value?.canDeleteBlock ? (openBlock(), createElementBlock(Fragment, { key: 3 }, [confirmingBlockId.value !== block.id ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 0,
						"data-content-delete-block": "",
						size: "sm",
						variant: "danger",
						disabled: busy.value,
						onClick: ($event) => confirmingBlockId.value = block.id
					}, {
						default: withCtx(() => [..._cache[7] || (_cache[7] = [createTextVNode(" Delete ", -1)])]),
						_: 1
					}, 8, ["disabled", "onClick"])) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [createVNode(unref(StudeoButton), {
						"data-content-delete-block-confirm": "",
						size: "sm",
						variant: "danger",
						loading: busy.value,
						onClick: ($event) => deleteBlock(block.id)
					}, {
						default: withCtx(() => [..._cache[8] || (_cache[8] = [createTextVNode(" Confirm ", -1)])]),
						_: 1
					}, 8, ["loading", "onClick"]), createVNode(unref(StudeoButton), {
						size: "sm",
						variant: "ghost",
						disabled: busy.value,
						onClick: _cache[0] || (_cache[0] = ($event) => confirmingBlockId.value = null)
					}, {
						default: withCtx(() => [..._cache[9] || (_cache[9] = [createTextVNode(" Cancel ", -1)])]),
						_: 1
					}, 8, ["disabled"])], 64))], 64)) : createCommentVNode("", true)
				])])) : createCommentVNode("", true), createVNode(ContentBlock_default, { block }, null, 8, ["block"])], 8, _hoisted_2$7);
			}), 128)) : (openBlock(true), createElementBlock(Fragment, { key: 1 }, renderList(blocks.value, (block) => {
				return openBlock(), createBlock(ContentBlock_default, {
					key: block.id,
					block
				}, null, 8, ["block"]);
			}), 128)), showAddBar.value ? (openBlock(), createElementBlock("div", _hoisted_6$5, [
				createVNode(unref(StudeoSelect), {
					modelValue: selectedBlockType.value,
					"onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => selectedBlockType.value = $event),
					"data-content-add-block-type": "",
					size: "sm",
					label: "Block type",
					options: allowedTypes.value,
					disabled: busy.value
				}, null, 8, [
					"modelValue",
					"options",
					"disabled"
				]),
				selectedBlockType.value === "embed" ? (openBlock(), createBlock(unref(StudeoInput), {
					key: 0,
					modelValue: embedProvider.value,
					"onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => embedProvider.value = $event),
					"data-content-add-block-embed-provider": "",
					size: "sm",
					label: "Embed provider",
					disabled: busy.value
				}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
				createVNode(unref(StudeoButton), {
					"data-content-add-block": "",
					size: "sm",
					variant: "secondary",
					loading: busy.value,
					onClick: addBlock
				}, {
					default: withCtx(() => [..._cache[10] || (_cache[10] = [createTextVNode(" Add Block ", -1)])]),
					_: 1
				}, 8, ["loading"]),
				errorMessage.value !== null ? (openBlock(), createBlock(unref(StudeoAlert), {
					key: 1,
					"data-content-slot-error": "",
					variant: "danger",
					dismissible: "",
					class: "basis-full",
					onDismiss: _cache[3] || (_cache[3] = ($event) => errorMessage.value = null)
				}, {
					default: withCtx(() => [createTextVNode(toDisplayString(errorMessage.value), 1)]),
					_: 1
				})) : createCommentVNode("", true)
			])) : createCommentVNode("", true)], 8, _hoisted_1$7)) : createCommentVNode("", true);
		};
	}
});
// resources/js/components/ContentArticle.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$6 = [
	"data-content-article",
	"data-content-layout",
	"data-content-variant",
	"data-content-hidden"
];
var _hoisted_2$6 = {
	key: 0,
	"data-studeo-scope": "",
	"data-content-article-controls": "",
	class: "studeo-content-structural-bar mb-2 flex flex-wrap items-center justify-between gap-2 rounded-(--studeo-radius-control) border px-3 py-1.5 text-xs"
};
var _hoisted_3$5 = { class: "flex flex-wrap items-center gap-2" };
var _hoisted_4$5 = { class: "flex flex-wrap items-center gap-1.5" };
var _hoisted_5$4 = {
	key: 0,
	"data-content-article-header": ""
};
var _hoisted_6$4 = {
	key: 0,
	"data-content-eyebrow": ""
};
var _hoisted_7$3 = {
	key: 1,
	"data-content-heading": ""
};
var _hoisted_8$3 = {
	key: 2,
	"data-content-subheading": ""
};
// resources/js/components/ContentArticle.vue
var ContentArticle_default = /* @__PURE__ */ defineComponent({
	__name: "ContentArticle",
	props: {
		article: {},
		articleKey: {},
		path: {}
	},
	setup(__props) {
		const props = __props;
		const docContext = useContentDocument();
		const sectionContext = useContentSection();
		const busy = ref(false);
		const confirmingDelete = ref(false);
		const errorMessage = ref(null);
		const isEditable = computed(() => isActiveDraftEditing(docContext));
		const resolvedArticle = computed(() => {
			const candidate = props.article ?? findArticle(docContext?.document.value ?? null, sectionContext?.value ?? null, props.path, props.articleKey);
			if (candidate === null) return null;
			if (!candidate.is_visible && !isEditable.value) return null;
			return candidate;
		});
		provide(CONTENT_ARTICLE_KEY, resolvedArticle);
		const parentSection = computed(() => {
			const doc = docContext?.document.value;
			const art = resolvedArticle.value;
			if (sectionContext?.value !== null && sectionContext?.value !== void 0) return sectionContext.value;
			if (doc === null || doc === void 0 || art === null) return null;
			return doc.sections.find((sec) => sec.articles.some((candidate) => candidate.id === art.id)) ?? null;
		});
		const sectionPolicy = computed(() => resolveSectionPolicy(docContext?.sectionPolicies.value ?? {}, parentSection.value?.key));
		const manage = computed(() => {
			const doc = docContext?.document.value ?? null;
			const sec = parentSection.value;
			if (doc === null || sec === null || docContext === null) return null;
			return canManageArticle(doc, sectionPolicy.value, docContext.abilities.value, sec, resolvedArticle.value, resolveArticleEditableFields(docContext, resolvedArticle.value?.id));
		});
		const articleIndex = computed(() => {
			const sec = parentSection.value;
			const art = resolvedArticle.value;
			if (sec === null || art === null) return -1;
			return sec.articles.findIndex((item) => item.id === art.id);
		});
		const canMoveUp = computed(() => (manage.value?.canReorder ?? false) && articleIndex.value > 0);
		const canMoveDown = computed(() => {
			const total = parentSection.value?.articles.length ?? 0;
			return (manage.value?.canReorder ?? false) && articleIndex.value >= 0 && articleIndex.value < total - 1;
		});
		const showControls = computed(() => {
			if (!isEditable.value || manage.value === null || resolvedArticle.value === null) return false;
			if ((docContext?.hideEmptyArticleControls.value ?? false) && manage.value.isEmptyContainer) return false;
			const hasAnyControl = manage.value.canEdit || manage.value.canToggleVisibility || manage.value.canReorder || manage.value.canDeleteBase;
			return !resolvedArticle.value.is_visible || hasAnyControl;
		});
		const slotNames = computed(() => {
			if (resolvedArticle.value === null) return [];
			const seen = /* @__PURE__ */ new Set();
			const names = [];
			for (const block of resolvedArticle.value.blocks) if (!seen.has(block.slot)) {
				seen.add(block.slot);
				names.push(block.slot);
			}
			if (names.length === 0 && isEditable.value && (manage.value?.canAddBlock ?? false)) names.push("default");
			return names;
		});
		async function runMutation(action) {
			busy.value = true;
			errorMessage.value = null;
			try {
				await action();
			} catch (error) {
				errorMessage.value = error instanceof Error ? error.message : "Unable to update article.";
			} finally {
				busy.value = false;
			}
		}
		async function toggleVisibility() {
			if (docContext?.client === null || docContext === null || resolvedArticle.value === null) return;
			const art = resolvedArticle.value;
			await runMutation(async () => {
				const refreshed = await docContext.client.updateArticle(art.id, { is_visible: !art.is_visible });
				docContext.applyRefresh(refreshed);
			});
		}
		async function moveArticle(direction) {
			const sec = parentSection.value;
			if (docContext?.client === null || docContext === null || sec === null) return;
			const idx = articleIndex.value;
			const target = idx + direction;
			if (idx < 0 || target < 0 || target >= sec.articles.length) return;
			const ids = sec.articles.map((item) => item.id);
			const [moved] = ids.splice(idx, 1);
			ids.splice(target, 0, moved);
			await runMutation(async () => {
				const refreshed = await docContext.client.reorderArticles(sec.id, { article_ids: ids });
				docContext.applyRefresh(refreshed);
			});
		}
		async function deleteArticle() {
			if (docContext?.client === null || docContext === null || resolvedArticle.value === null) return;
			const id = resolvedArticle.value.id;
			await runMutation(async () => {
				const refreshed = await docContext.client.deleteArticle(id);
				confirmingDelete.value = false;
				docContext.applyRefresh(refreshed);
			});
		}
		return (_ctx, _cache) => {
			return resolvedArticle.value !== null ? (openBlock(), createElementBlock("article", {
				key: 0,
				"data-content-article": resolvedArticle.value.key ?? String(resolvedArticle.value.id),
				"data-content-layout": resolvedArticle.value.layout,
				"data-content-variant": resolvedArticle.value.variant ?? void 0,
				"data-content-hidden": isEditable.value && !resolvedArticle.value.is_visible ? "true" : void 0
			}, [showControls.value && manage.value !== null ? (openBlock(), createElementBlock("div", _hoisted_2$6, [
				createElementVNode("div", _hoisted_3$5, [createVNode(unref(StudeoBadge), {
					variant: "neutral",
					size: "sm"
				}, {
					default: withCtx(() => [createTextVNode(" Article: " + toDisplayString(resolvedArticle.value.key ?? `#${resolvedArticle.value.id}`), 1)]),
					_: 1
				}), !resolvedArticle.value.is_visible ? (openBlock(), createBlock(unref(StudeoBadge), {
					key: 0,
					"data-content-article-hidden-badge": "",
					variant: "warning",
					size: "sm"
				}, {
					default: withCtx(() => [..._cache[6] || (_cache[6] = [createTextVNode(" Hidden ", -1)])]),
					_: 1
				})) : createCommentVNode("", true)]),
				createElementVNode("div", _hoisted_4$5, [
					manage.value.canEdit ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 0,
						"data-content-edit-article": "",
						size: "sm",
						variant: "secondary",
						disabled: busy.value,
						onClick: _cache[0] || (_cache[0] = ($event) => unref(docContext)?.openArticleInspector(resolvedArticle.value.id))
					}, {
						default: withCtx(() => [..._cache[7] || (_cache[7] = [createTextVNode(" Edit Article ", -1)])]),
						_: 1
					}, 8, ["disabled"])) : createCommentVNode("", true),
					manage.value.canToggleVisibility ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 1,
						"data-content-toggle-article-visibility": "",
						size: "sm",
						variant: "ghost",
						disabled: busy.value,
						onClick: toggleVisibility
					}, {
						default: withCtx(() => [createTextVNode(toDisplayString(resolvedArticle.value.is_visible ? "Hide" : "Show"), 1)]),
						_: 1
					}, 8, ["disabled"])) : createCommentVNode("", true),
					manage.value.canReorder ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 2,
						"data-content-article-move-up": "",
						size: "sm",
						variant: "ghost",
						disabled: busy.value || !canMoveUp.value,
						onClick: _cache[1] || (_cache[1] = ($event) => moveArticle(-1))
					}, {
						default: withCtx(() => [..._cache[8] || (_cache[8] = [createTextVNode(" Up ", -1)])]),
						_: 1
					}, 8, ["disabled"])) : createCommentVNode("", true),
					manage.value.canReorder ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 3,
						"data-content-article-move-down": "",
						size: "sm",
						variant: "ghost",
						disabled: busy.value || !canMoveDown.value,
						onClick: _cache[2] || (_cache[2] = ($event) => moveArticle(1))
					}, {
						default: withCtx(() => [..._cache[9] || (_cache[9] = [createTextVNode(" Down ", -1)])]),
						_: 1
					}, 8, ["disabled"])) : createCommentVNode("", true),
					manage.value.canDeleteBase ? (openBlock(), createElementBlock(Fragment, { key: 4 }, [!confirmingDelete.value ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 0,
						"data-content-delete-article": "",
						size: "sm",
						variant: "danger",
						disabled: busy.value || !manage.value.canDelete,
						onClick: _cache[3] || (_cache[3] = ($event) => confirmingDelete.value = true)
					}, {
						default: withCtx(() => [..._cache[10] || (_cache[10] = [createTextVNode(" Delete ", -1)])]),
						_: 1
					}, 8, ["disabled"])) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [createVNode(unref(StudeoButton), {
						"data-content-delete-article-confirm": "",
						size: "sm",
						variant: "danger",
						loading: busy.value,
						onClick: deleteArticle
					}, {
						default: withCtx(() => [..._cache[11] || (_cache[11] = [createTextVNode(" Confirm ", -1)])]),
						_: 1
					}, 8, ["loading"]), createVNode(unref(StudeoButton), {
						size: "sm",
						variant: "ghost",
						disabled: busy.value,
						onClick: _cache[4] || (_cache[4] = ($event) => confirmingDelete.value = false)
					}, {
						default: withCtx(() => [..._cache[12] || (_cache[12] = [createTextVNode(" Cancel ", -1)])]),
						_: 1
					}, 8, ["disabled"])], 64))], 64)) : createCommentVNode("", true)
				]),
				errorMessage.value !== null ? (openBlock(), createBlock(unref(StudeoAlert), {
					key: 0,
					"data-content-article-error": "",
					variant: "danger",
					dismissible: "",
					class: "basis-full",
					onDismiss: _cache[5] || (_cache[5] = ($event) => errorMessage.value = null)
				}, {
					default: withCtx(() => [createTextVNode(toDisplayString(errorMessage.value), 1)]),
					_: 1
				})) : createCommentVNode("", true)
			])) : createCommentVNode("", true), renderSlot(_ctx.$slots, "default", {}, () => [resolvedArticle.value.eyebrow || resolvedArticle.value.heading || resolvedArticle.value.subheading ? (openBlock(), createElementBlock("header", _hoisted_5$4, [
				resolvedArticle.value.eyebrow ? (openBlock(), createElementBlock("p", _hoisted_6$4, toDisplayString(resolvedArticle.value.eyebrow), 1)) : createCommentVNode("", true),
				resolvedArticle.value.heading ? (openBlock(), createElementBlock("h3", _hoisted_7$3, toDisplayString(resolvedArticle.value.heading), 1)) : createCommentVNode("", true),
				resolvedArticle.value.subheading ? (openBlock(), createElementBlock("p", _hoisted_8$3, toDisplayString(resolvedArticle.value.subheading), 1)) : createCommentVNode("", true)
			])) : createCommentVNode("", true), (openBlock(true), createElementBlock(Fragment, null, renderList(slotNames.value, (slotName) => {
				return openBlock(), createBlock(ContentSlot_default, {
					key: slotName,
					name: slotName
				}, null, 8, ["name"]);
			}), 128))])], 8, _hoisted_1$6)) : createCommentVNode("", true);
		};
	}
});
// resources/js/components/ContentSection.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$5 = [
	"id",
	"data-content-section",
	"data-content-variant",
	"data-content-hidden"
];
var _hoisted_2$5 = {
	key: 0,
	"data-studeo-scope": "",
	"data-content-section-controls": "",
	class: "studeo-content-structural-bar mb-3 flex flex-wrap items-center justify-between gap-2 rounded-(--studeo-radius-control) border px-3 py-2 text-xs"
};
var _hoisted_3$4 = { class: "flex flex-wrap items-center gap-2" };
var _hoisted_4$4 = { class: "flex flex-wrap items-center gap-1.5" };
var _hoisted_5$3 = {
	key: 0,
	"data-content-section-header": ""
};
var _hoisted_6$3 = {
	key: 0,
	"data-content-eyebrow": ""
};
var _hoisted_7$2 = {
	key: 1,
	"data-content-heading": ""
};
var _hoisted_8$2 = {
	key: 2,
	"data-content-subheading": ""
};
// resources/js/components/ContentSection.vue
var ContentSection_default = /* @__PURE__ */ defineComponent({
	__name: "ContentSection",
	props: {
		section: {},
		sectionKey: {},
		path: {}
	},
	setup(__props) {
		const props = __props;
		const docContext = useContentDocument();
		const busy = ref(false);
		const confirmingDelete = ref(false);
		const errorMessage = ref(null);
		const isEditable = computed(() => isActiveDraftEditing(docContext));
		const resolvedSection = computed(() => {
			const candidate = props.section ?? findSection(docContext?.document.value ?? null, props.sectionKey ?? props.path);
			if (candidate === null) return null;
			if (!candidate.is_visible && !isEditable.value) return null;
			return candidate;
		});
		provide(CONTENT_SECTION_KEY, resolvedSection);
		const sectionPolicy = computed(() => resolveSectionPolicy(docContext?.sectionPolicies.value ?? {}, resolvedSection.value?.key));
		const manage = computed(() => {
			const doc = docContext?.document.value ?? null;
			const sec = resolvedSection.value;
			if (doc === null || sec === null || docContext === null) return null;
			return canManageSection(doc, sectionPolicy.value, docContext.abilities.value, sec, resolveSectionEditableFields(docContext, sec.id));
		});
		const sectionIndex = computed(() => {
			const doc = docContext?.document.value;
			const sec = resolvedSection.value;
			if (doc === null || doc === void 0 || sec === null) return -1;
			return doc.sections.findIndex((item) => item.id === sec.id);
		});
		const canMoveUp = computed(() => (manage.value?.canReorder ?? false) && sectionIndex.value > 0);
		const canMoveDown = computed(() => {
			const total = docContext?.document.value?.sections.length ?? 0;
			return (manage.value?.canReorder ?? false) && sectionIndex.value >= 0 && sectionIndex.value < total - 1;
		});
		const showControls = computed(() => {
			if (!isEditable.value || manage.value === null || resolvedSection.value === null) return false;
			if ((docContext?.hideEmptySectionControls.value ?? false) && manage.value.isEmptyContainer) return false;
			const hasAnyControl = manage.value.canEdit || manage.value.canToggleVisibility || manage.value.canReorder || manage.value.canDelete || manage.value.canStampBase || manage.value.canAddArticle;
			return !resolvedSection.value.is_visible || hasAnyControl;
		});
		const visibleArticles = computed(() => {
			if (resolvedSection.value === null) return [];
			if (isEditable.value) return resolvedSection.value.articles;
			return resolvedSection.value.articles.filter((article) => article.is_visible);
		});
		async function runMutation(action) {
			busy.value = true;
			errorMessage.value = null;
			try {
				await action();
			} catch (error) {
				errorMessage.value = error instanceof Error ? error.message : "Unable to update section.";
			} finally {
				busy.value = false;
			}
		}
		async function toggleVisibility() {
			if (docContext?.client === null || docContext === null || resolvedSection.value === null) return;
			const sec = resolvedSection.value;
			await runMutation(async () => {
				const refreshed = await docContext.client.updateSection(sec.id, { is_visible: !sec.is_visible });
				docContext.applyRefresh(refreshed);
			});
		}
		async function moveSection(direction) {
			const doc = docContext?.document.value;
			if (docContext?.client === null || docContext === null || doc === null || doc === void 0) return;
			const idx = sectionIndex.value;
			const target = idx + direction;
			if (idx < 0 || target < 0 || target >= doc.sections.length) return;
			const ids = doc.sections.map((item) => item.id);
			const [moved] = ids.splice(idx, 1);
			ids.splice(target, 0, moved);
			await runMutation(async () => {
				const refreshed = await docContext.client.reorderSections(doc.id, { section_ids: ids });
				docContext.applyRefresh(refreshed);
			});
		}
		async function deleteSection() {
			if (docContext?.client === null || docContext === null || resolvedSection.value === null) return;
			const id = resolvedSection.value.id;
			await runMutation(async () => {
				const refreshed = await docContext.client.deleteSection(id);
				confirmingDelete.value = false;
				docContext.applyRefresh(refreshed);
			});
		}
		async function stampArticle() {
			if (docContext?.client === null || docContext === null || resolvedSection.value === null) return;
			const id = resolvedSection.value.id;
			await runMutation(async () => {
				const refreshed = await docContext.client.stampArticle(id, {});
				docContext.applyRefresh(refreshed);
			});
		}
		async function addFreeformArticle() {
			if (docContext?.client === null || docContext === null || resolvedSection.value === null) return;
			const sec = resolvedSection.value;
			await runMutation(async () => {
				const refreshed = await docContext.client.createArticle(sec.id, {
					layout: "default",
					heading: `Article ${sec.articles.length + 1}`
				});
				docContext.applyRefresh(refreshed);
			});
		}
		return (_ctx, _cache) => {
			return resolvedSection.value !== null ? (openBlock(), createElementBlock("section", {
				key: 0,
				id: resolvedSection.value.key ?? `section-${resolvedSection.value.id}`,
				"data-content-section": resolvedSection.value.key ?? String(resolvedSection.value.id),
				"data-content-variant": resolvedSection.value.variant ?? void 0,
				"data-content-hidden": isEditable.value && !resolvedSection.value.is_visible ? "true" : void 0
			}, [showControls.value && manage.value !== null ? (openBlock(), createElementBlock("div", _hoisted_2$5, [
				createElementVNode("div", _hoisted_3$4, [
					createVNode(unref(StudeoBadge), {
						variant: "neutral",
						size: "sm"
					}, {
						default: withCtx(() => [createTextVNode(" Section: " + toDisplayString(resolvedSection.value.key ?? `#${resolvedSection.value.id}`), 1)]),
						_: 1
					}),
					!resolvedSection.value.is_visible ? (openBlock(), createBlock(unref(StudeoBadge), {
						key: 0,
						"data-content-section-hidden-badge": "",
						variant: "warning",
						size: "sm"
					}, {
						default: withCtx(() => [..._cache[6] || (_cache[6] = [createTextVNode(" Hidden ", -1)])]),
						_: 1
					})) : createCommentVNode("", true),
					manage.value.isRepeatable ? (openBlock(), createBlock(unref(StudeoBadge), {
						key: 1,
						"data-content-repeatable-bounds": "",
						variant: "accent",
						size: "sm"
					}, {
						default: withCtx(() => [createTextVNode(toDisplayString(manage.value.articleCount) + " / " + toDisplayString(manage.value.maxArticles ?? "∞"), 1)]),
						_: 1
					})) : createCommentVNode("", true)
				]),
				createElementVNode("div", _hoisted_4$4, [
					manage.value.canEdit ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 0,
						"data-content-edit-section": "",
						size: "sm",
						variant: "secondary",
						disabled: busy.value,
						onClick: _cache[0] || (_cache[0] = ($event) => unref(docContext)?.openSectionInspector(resolvedSection.value.id))
					}, {
						default: withCtx(() => [..._cache[7] || (_cache[7] = [createTextVNode(" Edit Section ", -1)])]),
						_: 1
					}, 8, ["disabled"])) : createCommentVNode("", true),
					manage.value.canToggleVisibility ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 1,
						"data-content-toggle-section-visibility": "",
						size: "sm",
						variant: "ghost",
						disabled: busy.value,
						onClick: toggleVisibility
					}, {
						default: withCtx(() => [createTextVNode(toDisplayString(resolvedSection.value.is_visible ? "Hide" : "Show"), 1)]),
						_: 1
					}, 8, ["disabled"])) : createCommentVNode("", true),
					manage.value.canReorder ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 2,
						"data-content-section-move-up": "",
						size: "sm",
						variant: "ghost",
						disabled: busy.value || !canMoveUp.value,
						onClick: _cache[1] || (_cache[1] = ($event) => moveSection(-1))
					}, {
						default: withCtx(() => [..._cache[8] || (_cache[8] = [createTextVNode(" Up ", -1)])]),
						_: 1
					}, 8, ["disabled"])) : createCommentVNode("", true),
					manage.value.canReorder ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 3,
						"data-content-section-move-down": "",
						size: "sm",
						variant: "ghost",
						disabled: busy.value || !canMoveDown.value,
						onClick: _cache[2] || (_cache[2] = ($event) => moveSection(1))
					}, {
						default: withCtx(() => [..._cache[9] || (_cache[9] = [createTextVNode(" Down ", -1)])]),
						_: 1
					}, 8, ["disabled"])) : createCommentVNode("", true),
					manage.value.canStampBase ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 4,
						"data-content-stamp-article": "",
						size: "sm",
						variant: "primary",
						disabled: busy.value || !manage.value.canStamp,
						onClick: stampArticle
					}, {
						default: withCtx(() => [..._cache[10] || (_cache[10] = [createTextVNode(" Add Item ", -1)])]),
						_: 1
					}, 8, ["disabled"])) : manage.value.canAddArticle ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 5,
						"data-content-add-article": "",
						size: "sm",
						variant: "primary",
						disabled: busy.value,
						onClick: addFreeformArticle
					}, {
						default: withCtx(() => [..._cache[11] || (_cache[11] = [createTextVNode(" Add Article ", -1)])]),
						_: 1
					}, 8, ["disabled"])) : createCommentVNode("", true),
					manage.value.canDelete ? (openBlock(), createElementBlock(Fragment, { key: 6 }, [!confirmingDelete.value ? (openBlock(), createBlock(unref(StudeoButton), {
						key: 0,
						"data-content-delete-section": "",
						size: "sm",
						variant: "danger",
						disabled: busy.value,
						onClick: _cache[3] || (_cache[3] = ($event) => confirmingDelete.value = true)
					}, {
						default: withCtx(() => [..._cache[12] || (_cache[12] = [createTextVNode(" Delete ", -1)])]),
						_: 1
					}, 8, ["disabled"])) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [createVNode(unref(StudeoButton), {
						"data-content-delete-section-confirm": "",
						size: "sm",
						variant: "danger",
						loading: busy.value,
						onClick: deleteSection
					}, {
						default: withCtx(() => [..._cache[13] || (_cache[13] = [createTextVNode(" Confirm ", -1)])]),
						_: 1
					}, 8, ["loading"]), createVNode(unref(StudeoButton), {
						size: "sm",
						variant: "ghost",
						disabled: busy.value,
						onClick: _cache[4] || (_cache[4] = ($event) => confirmingDelete.value = false)
					}, {
						default: withCtx(() => [..._cache[14] || (_cache[14] = [createTextVNode(" Cancel ", -1)])]),
						_: 1
					}, 8, ["disabled"])], 64))], 64)) : createCommentVNode("", true)
				]),
				errorMessage.value !== null ? (openBlock(), createBlock(unref(StudeoAlert), {
					key: 0,
					"data-content-section-error": "",
					variant: "danger",
					dismissible: "",
					class: "basis-full",
					onDismiss: _cache[5] || (_cache[5] = ($event) => errorMessage.value = null)
				}, {
					default: withCtx(() => [createTextVNode(toDisplayString(errorMessage.value), 1)]),
					_: 1
				})) : createCommentVNode("", true)
			])) : createCommentVNode("", true), renderSlot(_ctx.$slots, "default", {}, () => [resolvedSection.value.eyebrow || resolvedSection.value.heading || resolvedSection.value.subheading ? (openBlock(), createElementBlock("header", _hoisted_5$3, [
				resolvedSection.value.eyebrow ? (openBlock(), createElementBlock("p", _hoisted_6$3, toDisplayString(resolvedSection.value.eyebrow), 1)) : createCommentVNode("", true),
				resolvedSection.value.heading ? (openBlock(), createElementBlock("h2", _hoisted_7$2, toDisplayString(resolvedSection.value.heading), 1)) : createCommentVNode("", true),
				resolvedSection.value.subheading ? (openBlock(), createElementBlock("p", _hoisted_8$2, toDisplayString(resolvedSection.value.subheading), 1)) : createCommentVNode("", true)
			])) : createCommentVNode("", true), (openBlock(true), createElementBlock(Fragment, null, renderList(visibleArticles.value, (article) => {
				return openBlock(), createBlock(ContentArticle_default, {
					key: article.id,
					article
				}, null, 8, ["article"]);
			}), 128))])], 8, _hoisted_1$5)) : createCommentVNode("", true);
		};
	}
});
// resources/js/components/ContentStructuralInspectorDrawer.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$4 = ["aria-label"];
var _hoisted_2$4 = { class: "flex items-center justify-between border-b border-(color:--studeo-color-border) px-5 py-4" };
var _hoisted_3$3 = { class: "flex items-center gap-2" };
var _hoisted_4$3 = { class: "text-base font-semibold" };
var _hoisted_5$2 = { class: "flex-1 space-y-4 overflow-y-auto p-5" };
var _hoisted_6$2 = { class: "flex items-center justify-end gap-2 border-t border-(color:--studeo-color-border) px-5 py-3" };
// resources/js/components/ContentStructuralInspectorDrawer.vue
var ContentStructuralInspectorDrawer_default = /* @__PURE__ */ defineComponent({
	__name: "ContentStructuralInspectorDrawer",
	setup(__props) {
		const docContext = useContentDocument();
		const activeSection = computed(() => findSectionById(docContext?.document.value ?? null, docContext?.activeSectionInspectorId.value ?? null));
		const activeArticleMatch = computed(() => findArticleById(docContext?.document.value ?? null, docContext?.activeArticleInspectorId.value ?? null));
		const activeArticle = computed(() => activeArticleMatch.value?.article ?? null);
		const mode = computed(() => {
			if (activeSection.value !== null) return "section";
			if (activeArticle.value !== null) return "article";
			return null;
		});
		const activeCapabilities = computed(() => {
			const doc = docContext?.document.value;
			if (doc === null || doc === void 0 || docContext === null) return null;
			const sectionKey = activeSection.value?.key ?? activeArticleMatch.value?.section.key ?? null;
			return resolveSectionCapabilities(doc, resolveSectionPolicy(docContext.sectionPolicies.value, sectionKey));
		});
		const sectionVariantOptions = computed(() => allowedOptionsForField(docContext?.presets.value.section_variants, activeCapabilities.value?.allowed_variants));
		const articleLayoutOptions = computed(() => allowedOptionsForField(docContext?.presets.value.article_layouts, activeCapabilities.value?.allowed_layouts));
		const articleVariantOptions = computed(() => allowedOptionsForField(docContext?.presets.value.article_variants, activeCapabilities.value?.allowed_variants));
		const canChangeSectionVariant = computed(() => activeCapabilities.value?.can_change_section_variant === true);
		const canChangeArticleLayout = computed(() => activeCapabilities.value?.can_change_article_layout === true);
		const canToggleVisibility = computed(() => activeCapabilities.value?.can_toggle_visibility !== false);
		const editableFields = computed(() => {
			if (mode.value === "section") return resolveSectionEditableFields(docContext, activeSection.value?.id);
			if (mode.value === "article") return resolveArticleEditableFields(docContext, activeArticle.value?.id);
			return null;
		});
		function canField(field) {
			return isFieldEditable(editableFields.value, field);
		}
		const saving = ref(false);
		const errorMessage = ref(null);
		const form = ref({
			eyebrow: "",
			heading: "",
			subheading: "",
			icon: "",
			layout: "default",
			variant: "",
			is_visible: true
		});
		watch([activeSection, activeArticle], ([sec, art]) => {
			errorMessage.value = null;
			if (sec !== null) {
				form.value = {
					eyebrow: sec.eyebrow ?? "",
					heading: sec.heading ?? "",
					subheading: sec.subheading ?? "",
					icon: sec.icon ?? "",
					layout: "default",
					variant: sec.variant ?? "",
					is_visible: sec.is_visible
				};
				return;
			}
			if (art !== null) form.value = {
				eyebrow: art.eyebrow ?? "",
				heading: art.heading ?? "",
				subheading: art.subheading ?? "",
				icon: art.icon ?? "",
				layout: art.layout,
				variant: art.variant ?? "",
				is_visible: art.is_visible
			};
		}, { immediate: true });
		async function saveStructure() {
			if (docContext === null || docContext.client === null || mode.value === null) return;
			saving.value = true;
			errorMessage.value = null;
			try {
				if (mode.value === "section" && activeSection.value !== null) {
					const raw = {
						eyebrow: form.value.eyebrow.trim() || null,
						heading: form.value.heading.trim() || null,
						subheading: form.value.subheading.trim() || null,
						icon: form.value.icon.trim() || null
					};
					if (canChangeSectionVariant.value) raw.variant = form.value.variant.trim() || null;
					const payload = filterPayloadByAllowedFields(raw, editableFields.value);
					if (canToggleVisibility.value) payload.is_visible = form.value.is_visible;
					const refreshed = await docContext.client.updateSection(activeSection.value.id, payload);
					docContext.applyRefresh(refreshed);
				} else if (mode.value === "article" && activeArticle.value !== null) {
					const raw = {
						eyebrow: form.value.eyebrow.trim() || null,
						heading: form.value.heading.trim() || null,
						subheading: form.value.subheading.trim() || null,
						icon: form.value.icon.trim() || null,
						variant: form.value.variant.trim() || null
					};
					if (canChangeArticleLayout.value) raw.layout = form.value.layout.trim() || "default";
					const payload = filterPayloadByAllowedFields(raw, editableFields.value);
					if (canToggleVisibility.value) payload.is_visible = form.value.is_visible;
					const refreshed = await docContext.client.updateArticle(activeArticle.value.id, payload);
					docContext.applyRefresh(refreshed);
				}
				docContext.closeStructuralInspector();
			} catch (error) {
				errorMessage.value = error instanceof Error ? error.message : "Unable to save structural metadata.";
			} finally {
				saving.value = false;
			}
		}
		return (_ctx, _cache) => {
			return mode.value !== null && unref(isActiveDraftEditing)(unref(docContext)) && unref(docContext) !== null ? (openBlock(), createElementBlock("aside", {
				key: 0,
				"data-studeo-scope": "",
				"data-content-structural-drawer": "",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": mode.value === "section" ? "Inspect section" : "Inspect article",
				class: "studeo-content-drawer fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-(color:--studeo-color-border) bg-(color:--studeo-color-surface) text-(color:--studeo-color-text) shadow-xl"
			}, [
				createElementVNode("div", _hoisted_2$4, [createElementVNode("div", _hoisted_3$3, [createElementVNode("h3", _hoisted_4$3, toDisplayString(mode.value === "section" ? "Section Inspector" : "Article Inspector"), 1), createVNode(unref(StudeoBadge), { variant: "accent" }, {
					default: withCtx(() => [createTextVNode(toDisplayString(mode.value), 1)]),
					_: 1
				})]), createVNode(unref(StudeoButton), {
					"data-content-structural-close": "",
					size: "sm",
					variant: "ghost",
					onClick: _cache[0] || (_cache[0] = ($event) => unref(docContext).closeStructuralInspector())
				}, {
					default: withCtx(() => [..._cache[14] || (_cache[14] = [createTextVNode(" Close ", -1)])]),
					_: 1
				})]),
				createElementVNode("div", _hoisted_5$2, [
					errorMessage.value !== null ? (openBlock(), createBlock(unref(StudeoAlert), {
						key: 0,
						"data-content-structural-error": "",
						variant: "danger",
						dismissible: "",
						onDismiss: _cache[1] || (_cache[1] = ($event) => errorMessage.value = null)
					}, {
						default: withCtx(() => [createTextVNode(toDisplayString(errorMessage.value), 1)]),
						_: 1
					})) : createCommentVNode("", true),
					canField("eyebrow") ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 1,
						modelValue: form.value.eyebrow,
						"onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => form.value.eyebrow = $event),
						"data-content-structural-eyebrow": "",
						label: "Eyebrow",
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					canField("heading") ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 2,
						modelValue: form.value.heading,
						"onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => form.value.heading = $event),
						"data-content-structural-heading": "",
						label: "Heading",
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					canField("subheading") ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 3,
						modelValue: form.value.subheading,
						"onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => form.value.subheading = $event),
						"data-content-structural-subheading": "",
						label: "Subheading",
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					canField("icon") ? (openBlock(), createBlock(unref(StudeoInput), {
						key: 4,
						modelValue: form.value.icon,
						"onUpdate:modelValue": _cache[5] || (_cache[5] = ($event) => form.value.icon = $event),
						"data-content-structural-icon": "",
						label: "Icon",
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true),
					mode.value === "article" ? (openBlock(), createElementBlock(Fragment, { key: 5 }, [canField("layout") ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [articleLayoutOptions.value.length > 0 ? (openBlock(), createBlock(unref(StudeoSelect), {
						key: 0,
						modelValue: form.value.layout,
						"onUpdate:modelValue": _cache[6] || (_cache[6] = ($event) => form.value.layout = $event),
						"data-content-structural-layout": "",
						label: "Layout",
						options: articleLayoutOptions.value,
						disabled: saving.value || !canChangeArticleLayout.value
					}, null, 8, [
						"modelValue",
						"options",
						"disabled"
					])) : (openBlock(), createBlock(unref(StudeoInput), {
						key: 1,
						modelValue: form.value.layout,
						"onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => form.value.layout = $event),
						"data-content-structural-layout": "",
						label: "Layout",
						disabled: saving.value || !canChangeArticleLayout.value
					}, null, 8, ["modelValue", "disabled"]))], 64)) : createCommentVNode("", true), canField("variant") ? (openBlock(), createElementBlock(Fragment, { key: 1 }, [articleVariantOptions.value.length > 0 ? (openBlock(), createBlock(unref(StudeoSelect), {
						key: 0,
						modelValue: form.value.variant,
						"onUpdate:modelValue": _cache[8] || (_cache[8] = ($event) => form.value.variant = $event),
						"data-content-structural-variant": "",
						label: "Variant",
						placeholder: "Default variant",
						options: articleVariantOptions.value,
						disabled: saving.value
					}, null, 8, [
						"modelValue",
						"options",
						"disabled"
					])) : (openBlock(), createBlock(unref(StudeoInput), {
						key: 1,
						modelValue: form.value.variant,
						"onUpdate:modelValue": _cache[9] || (_cache[9] = ($event) => form.value.variant = $event),
						"data-content-structural-variant": "",
						label: "Variant",
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"]))], 64)) : createCommentVNode("", true)], 64)) : canField("variant") ? (openBlock(), createElementBlock(Fragment, { key: 6 }, [sectionVariantOptions.value.length > 0 ? (openBlock(), createBlock(unref(StudeoSelect), {
						key: 0,
						modelValue: form.value.variant,
						"onUpdate:modelValue": _cache[10] || (_cache[10] = ($event) => form.value.variant = $event),
						"data-content-structural-variant": "",
						label: "Variant",
						placeholder: "Default variant",
						options: sectionVariantOptions.value,
						disabled: saving.value || !canChangeSectionVariant.value
					}, null, 8, [
						"modelValue",
						"options",
						"disabled"
					])) : (openBlock(), createBlock(unref(StudeoInput), {
						key: 1,
						modelValue: form.value.variant,
						"onUpdate:modelValue": _cache[11] || (_cache[11] = ($event) => form.value.variant = $event),
						"data-content-structural-variant": "",
						label: "Variant",
						disabled: saving.value || !canChangeSectionVariant.value
					}, null, 8, ["modelValue", "disabled"]))], 64)) : createCommentVNode("", true),
					canToggleVisibility.value ? (openBlock(), createBlock(unref(StudeoSwitch), {
						key: 7,
						modelValue: form.value.is_visible,
						"onUpdate:modelValue": _cache[12] || (_cache[12] = ($event) => form.value.is_visible = $event),
						"data-content-structural-visible": "",
						label: "Visible publicly",
						disabled: saving.value
					}, null, 8, ["modelValue", "disabled"])) : createCommentVNode("", true)
				]),
				createElementVNode("div", _hoisted_6$2, [createVNode(unref(StudeoButton), {
					size: "sm",
					variant: "secondary",
					disabled: saving.value,
					onClick: _cache[13] || (_cache[13] = ($event) => unref(docContext).closeStructuralInspector())
				}, {
					default: withCtx(() => [..._cache[15] || (_cache[15] = [createTextVNode(" Cancel ", -1)])]),
					_: 1
				}, 8, ["disabled"]), createVNode(unref(StudeoButton), {
					"data-content-structural-save": "",
					size: "sm",
					variant: "primary",
					loading: saving.value,
					onClick: saveStructure
				}, {
					default: withCtx(() => [..._cache[16] || (_cache[16] = [createTextVNode(" Save changes ", -1)])]),
					_: 1
				}, 8, ["loading"])])
			], 8, _hoisted_1$4)) : createCommentVNode("", true);
		};
	}
});
// resources/js/components/ContentDocument.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$3 = ["data-content-document"];
var _hoisted_2$3 = {
	key: 1,
	"data-studeo-scope": "",
	"data-content-add-section-bar": "",
	class: "mt-4 flex flex-wrap items-center gap-3 rounded-(--studeo-radius-container) border border-dashed border-(color:--studeo-color-border-strong) p-4"
};
// resources/js/components/ContentDocument.vue
var ContentDocument_default = /* @__PURE__ */ defineComponent({
	__name: "ContentDocument",
	props: {
		document: {},
		editable: {
			type: Boolean,
			default: false
		},
		preview: {
			type: Boolean,
			default: false
		},
		embedsEnabled: {
			type: Boolean,
			default: false
		},
		hideEmptyArticleControls: {
			type: Boolean,
			default: false
		},
		hideEmptySectionControls: {
			type: Boolean,
			default: false
		},
		blockTypes: { default: () => [
			"text",
			"list",
			"image",
			"cta",
			"embed"
		] },
		sectionPolicies: { default: () => ({}) },
		editableFields: { default: () => ({ ...EMPTY_EDITABLE_FIELDS_MAP }) },
		mediaRequirements: { default: () => ({ ...EMPTY_MEDIA_REQUIREMENTS_MAP }) },
		abilities: { default: () => ({}) },
		hasDraft: {
			type: Boolean,
			default: false
		},
		hasPublished: {
			type: Boolean,
			default: false
		},
		endpoints: { default: () => ({}) },
		presets: { default: () => ({}) },
		uploadMaxKb: { default: 10240 },
		listMaxDepth: { default: 5 },
		client: { default: null }
	},
	setup(__props) {
		const props = __props;
		const localDocument = ref(props.document);
		const localSectionPolicies = ref(props.sectionPolicies);
		const localEditableFields = ref(normalizeEditableFieldsMap(props.editableFields));
		const localMediaRequirements = ref(normalizeMediaRequirementsMap(props.mediaRequirements));
		const localAbilities = ref(props.abilities);
		const localHasDraft = ref(props.hasDraft || props.document?.state === "draft");
		const localHasPublished = ref(props.hasPublished || props.document?.state === "published");
		const localPreview = ref(props.preview);
		const activeInspectorBlockId = ref(null);
		const activeSectionInspectorId = ref(null);
		const activeArticleInspectorId = ref(null);
		const addingSection = ref(false);
		const sectionError = ref(null);
		watch(() => props.document, (nextDoc) => {
			localDocument.value = nextDoc;
			if (nextDoc !== null) localHasDraft.value = props.hasDraft || nextDoc.state === "draft";
		});
		watch(() => props.sectionPolicies, (nextPolicies) => {
			localSectionPolicies.value = nextPolicies;
		});
		watch(() => props.editableFields, (nextFields) => {
			localEditableFields.value = normalizeEditableFieldsMap(nextFields);
		});
		watch(() => props.mediaRequirements, (nextRequirements) => {
			localMediaRequirements.value = normalizeMediaRequirementsMap(nextRequirements);
		});
		watch(() => props.abilities, (nextAbilities) => {
			localAbilities.value = nextAbilities;
		});
		watch(() => props.hasDraft, (nextHasDraft) => {
			localHasDraft.value = nextHasDraft;
		});
		watch(() => props.hasPublished, (nextHasPublished) => {
			localHasPublished.value = nextHasPublished;
		});
		watch(() => props.preview, (nextPreview) => {
			localPreview.value = nextPreview;
		});
		const resolvedClient = props.client ?? (props.editable ? createContentClient({ endpoints: props.endpoints }) : null);
		function openInspector(blockId) {
			activeSectionInspectorId.value = null;
			activeArticleInspectorId.value = null;
			activeInspectorBlockId.value = blockId;
		}
		function closeInspector() {
			activeInspectorBlockId.value = null;
		}
		function openSectionInspector(sectionId) {
			activeInspectorBlockId.value = null;
			activeArticleInspectorId.value = null;
			activeSectionInspectorId.value = sectionId;
		}
		function openArticleInspector(articleId) {
			activeInspectorBlockId.value = null;
			activeSectionInspectorId.value = null;
			activeArticleInspectorId.value = articleId;
		}
		function closeStructuralInspector() {
			activeSectionInspectorId.value = null;
			activeArticleInspectorId.value = null;
		}
		function togglePreview() {
			localPreview.value = !localPreview.value;
			if (localPreview.value) {
				activeInspectorBlockId.value = null;
				activeSectionInspectorId.value = null;
				activeArticleInspectorId.value = null;
			}
		}
		function applyRefresh(payload) {
			localDocument.value = payload.document;
			localSectionPolicies.value = payload.section_policies;
			if (payload.editable_fields !== void 0) localEditableFields.value = normalizeEditableFieldsMap(payload.editable_fields);
			if (payload.media_requirements !== void 0) localMediaRequirements.value = normalizeMediaRequirementsMap(payload.media_requirements);
			localAbilities.value = payload.abilities;
			localHasDraft.value = payload.has_draft;
			localHasPublished.value = payload.has_published;
			if (payload.document?.state !== "draft") {
				activeInspectorBlockId.value = null;
				activeSectionInspectorId.value = null;
				activeArticleInspectorId.value = null;
				localPreview.value = false;
			}
		}
		provide(CONTENT_CONTEXT_KEY, {
			document: computed(() => localDocument.value),
			editable: computed(() => props.editable),
			preview: computed(() => localPreview.value),
			embedsEnabled: computed(() => props.embedsEnabled),
			hideEmptyArticleControls: computed(() => props.hideEmptyArticleControls),
			hideEmptySectionControls: computed(() => props.hideEmptySectionControls),
			blockTypes: computed(() => props.blockTypes),
			sectionPolicies: computed(() => localSectionPolicies.value),
			editableFields: computed(() => localEditableFields.value),
			mediaRequirements: computed(() => localMediaRequirements.value),
			abilities: computed(() => localAbilities.value),
			hasDraft: computed(() => localHasDraft.value),
			hasPublished: computed(() => localHasPublished.value),
			presets: computed(() => props.presets),
			uploadMaxKb: computed(() => props.uploadMaxKb),
			listMaxDepth: computed(() => props.listMaxDepth),
			client: resolvedClient,
			activeInspectorBlockId: computed(() => activeInspectorBlockId.value),
			activeSectionInspectorId: computed(() => activeSectionInspectorId.value),
			activeArticleInspectorId: computed(() => activeArticleInspectorId.value),
			openInspector,
			closeInspector,
			openSectionInspector,
			openArticleInspector,
			closeStructuralInspector,
			togglePreview,
			applyRefresh
		});
		const isDraftEditing = computed(() => props.editable && !localPreview.value && localDocument.value?.state === "draft");
		const canAddSection = computed(() => isDraftEditing.value && localDocument.value !== null && localAbilities.value["content.section.create"] === true && localDocument.value.capabilities.can_add_sections === true);
		async function addSection() {
			if (resolvedClient === null || localDocument.value === null) return;
			addingSection.value = true;
			sectionError.value = null;
			try {
				const index = localDocument.value.sections.length + 1;
				applyRefresh(await resolvedClient.createSection(localDocument.value.id, { heading: `Section ${index}` }));
			} catch (error) {
				sectionError.value = error instanceof Error ? error.message : "Unable to add section.";
			} finally {
				addingSection.value = false;
			}
		}
		const visibleSections = computed(() => {
			if (localDocument.value === null) return [];
			if (isDraftEditing.value) return localDocument.value.sections;
			return localDocument.value.sections.filter((section) => section.is_visible);
		});
		return (_ctx, _cache) => {
			return localDocument.value !== null ? (openBlock(), createElementBlock("div", {
				key: 0,
				"data-content-document": localDocument.value.blueprint_key ?? "freeform"
			}, [
				__props.editable ? (openBlock(), createBlock(ContentDraftBar_default, { key: 0 })) : createCommentVNode("", true),
				renderSlot(_ctx.$slots, "default", {}, () => [(openBlock(true), createElementBlock(Fragment, null, renderList(visibleSections.value, (section) => {
					return openBlock(), createBlock(ContentSection_default, {
						key: section.id,
						section
					}, null, 8, ["section"]);
				}), 128))]),
				canAddSection.value ? (openBlock(), createElementBlock("div", _hoisted_2$3, [createVNode(unref(StudeoButton), {
					"data-content-add-section": "",
					size: "sm",
					variant: "secondary",
					loading: addingSection.value,
					onClick: addSection
				}, {
					default: withCtx(() => [..._cache[1] || (_cache[1] = [createTextVNode(" Add Section ", -1)])]),
					_: 1
				}, 8, ["loading"]), sectionError.value !== null ? (openBlock(), createBlock(unref(StudeoAlert), {
					key: 0,
					"data-content-add-section-error": "",
					variant: "danger",
					dismissible: "",
					onDismiss: _cache[0] || (_cache[0] = ($event) => sectionError.value = null)
				}, {
					default: withCtx(() => [createTextVNode(toDisplayString(sectionError.value), 1)]),
					_: 1
				})) : createCommentVNode("", true)])) : createCommentVNode("", true),
				isDraftEditing.value && activeInspectorBlockId.value !== null ? (openBlock(), createBlock(ContentInspectorDrawer_default, { key: 2 })) : createCommentVNode("", true),
				isDraftEditing.value && (activeSectionInspectorId.value !== null || activeArticleInspectorId.value !== null) ? (openBlock(), createBlock(ContentStructuralInspectorDrawer_default, { key: 3 })) : createCommentVNode("", true)
			], 8, _hoisted_1$3)) : createCommentVNode("", true);
		};
	}
});
// resources/js/Pages/Content/EditorShowcase.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$2 = { class: "studeo-content-shell mx-auto max-w-5xl space-y-6 px-4 py-8" };
var _hoisted_2$2 = ["content"];
var _hoisted_3$2 = { class: "flex flex-wrap items-center justify-between gap-4 border-b border-(color:--studeo-color-border) pb-4" };
var _hoisted_4$2 = { class: "text-xs font-medium uppercase tracking-wide" };
// resources/js/Pages/Content/EditorShowcase.vue
var EditorShowcase_default = /* @__PURE__ */ defineComponent({
	__name: "EditorShowcase",
	props: {
		document: {},
		editable: { type: Boolean },
		slug: {},
		title: {},
		robots: {}
	},
	setup(__props) {
		const page = usePage();
		const hasDraft = computed(() => Boolean(page.props.has_draft));
		const hasPublished = computed(() => Boolean(page.props.has_published));
		const sectionPolicies = computed(() => page.props.section_policies ?? {});
		const editableFields = computed(() => page.props.editable_fields ?? {});
		const mediaRequirements = computed(() => page.props.media_requirements ?? {});
		const abilities = computed(() => page.props.abilities ?? {});
		const endpoints = computed(() => page.props.endpoints ?? {});
		const presets = computed(() => page.props.presets ?? {});
		const blockTypes = computed(() => Array.isArray(page.props.block_types) ? page.props.block_types : [
			"text",
			"list",
			"image",
			"cta",
			"embed"
		]);
		const embedsEnabled = computed(() => Boolean(page.props.embeds_enabled));
		const hideEmptyArticleControls = computed(() => Boolean(page.props.hide_empty_article_controls));
		const hideEmptySectionControls = computed(() => Boolean(page.props.hide_empty_section_controls));
		const uploadMaxKb = computed(() => typeof page.props.upload_max_kb === "number" ? page.props.upload_max_kb : 10240);
		const listMaxDepth = computed(() => typeof page.props.list_max_depth === "number" ? page.props.list_max_depth : 5);
		return (_ctx, _cache) => {
			return openBlock(), createElementBlock("div", _hoisted_1$2, [
				createVNode(unref(Head), { title: __props.title }, {
					default: withCtx(() => [createElementVNode("meta", {
						"head-key": "robots",
						name: "robots",
						content: __props.robots
					}, null, 8, _hoisted_2$2)]),
					_: 1
				}, 8, ["title"]),
				createElementVNode("div", _hoisted_3$2, [createElementVNode("div", null, [createElementVNode("p", _hoisted_4$2, " Interactive Editor Showcase (" + toDisplayString(__props.slug) + ") ", 1), _cache[0] || (_cache[0] = createElementVNode("h1", { class: "text-2xl font-bold" }, " Dual-Mode Editorial Workspace ", -1))]), createVNode(unref(Link), {
					href: "/content-inertia-vue-gallery",
					class: "text-sm font-medium underline"
				}, {
					default: withCtx(() => [..._cache[1] || (_cache[1] = [createTextVNode(" All showcases ", -1)])]),
					_: 1
				})]),
				createVNode(ContentDocument_default, {
					document: __props.document,
					editable: __props.editable,
					"has-draft": hasDraft.value,
					"has-published": hasPublished.value,
					"section-policies": sectionPolicies.value,
					"editable-fields": editableFields.value,
					"media-requirements": mediaRequirements.value,
					abilities: abilities.value,
					endpoints: endpoints.value,
					presets: presets.value,
					"block-types": blockTypes.value,
					"embeds-enabled": embedsEnabled.value,
					"hide-empty-article-controls": hideEmptyArticleControls.value,
					"hide-empty-section-controls": hideEmptySectionControls.value,
					"upload-max-kb": uploadMaxKb.value,
					"list-max-depth": listMaxDepth.value,
					class: "space-y-8"
				}, null, 8, [
					"document",
					"editable",
					"has-draft",
					"has-published",
					"section-policies",
					"editable-fields",
					"media-requirements",
					"abilities",
					"endpoints",
					"presets",
					"block-types",
					"embeds-enabled",
					"hide-empty-article-controls",
					"hide-empty-section-controls",
					"upload-max-kb",
					"list-max-depth"
				])
			]);
		};
	}
});
// resources/js/Pages/Content/Gallery.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$1 = { class: "studeo-content-shell mx-auto max-w-5xl space-y-6 px-4 py-8" };
var _hoisted_2$1 = ["content"];
var _hoisted_3$1 = { class: "flex flex-wrap items-center justify-between gap-4" };
var _hoisted_4$1 = { class: "flex items-center gap-3" };
var _hoisted_5$1 = {
	key: 0,
	class: "grid gap-4 md:grid-cols-2"
};
var _hoisted_6$1 = { class: "space-y-2" };
var _hoisted_7$1 = { class: "flex items-center justify-between gap-2" };
var _hoisted_8$1 = { class: "flex flex-wrap items-center justify-between gap-3" };
var _hoisted_9$1 = { class: "flex flex-wrap gap-3" };
var _hoisted_10$1 = { class: "overflow-x-auto" };
var _hoisted_11$1 = { class: "w-full text-left text-sm" };
var _hoisted_12$1 = ["data-component"];
var _hoisted_13$1 = { class: "py-2 pr-4 font-(family-name:--studeo-font-family-mono)" };
var _hoisted_14 = { class: "py-2 pr-4 font-(family-name:--studeo-font-family-mono)" };
var _hoisted_15 = { class: "py-2 pr-4" };
var _hoisted_16 = { class: "py-2 pr-4" };
var _hoisted_17 = { class: "py-2" };
// resources/js/Pages/Content/Gallery.vue
var Gallery_default = /* @__PURE__ */ defineComponent({
	__name: "Gallery",
	props: {
		rows: {},
		showcases: { default: () => [] },
		title: {},
		robots: {}
	},
	setup(__props) {
		return (_ctx, _cache) => {
			return openBlock(), createElementBlock("div", _hoisted_1$1, [
				createVNode(unref(Head), { title: __props.title }, {
					default: withCtx(() => [createElementVNode("meta", {
						"head-key": "robots",
						name: "robots",
						content: __props.robots
					}, null, 8, _hoisted_2$1)]),
					_: 1
				}, 8, ["title"]),
				createElementVNode("div", _hoisted_3$1, [createElementVNode("div", null, [createVNode(unref(StudeoHeading), {
					level: 1,
					size: "xl"
				}, {
					default: withCtx(() => [createTextVNode(toDisplayString(__props.title), 1)]),
					_: 1
				}), createVNode(unref(StudeoText), { class: "mt-1 text-sm" }, {
					default: withCtx(() => [..._cache[0] || (_cache[0] = [createTextVNode(" Dual-mode Vue 3 component contract and Option P1 token integration showcase for studeo/content-inertia-vue. ", -1)])]),
					_: 1
				})]), createElementVNode("div", _hoisted_4$1, [
					_cache[3] || (_cache[3] = createElementVNode("span", {
						id: "content-token-probe",
						"data-content-token-probe": "",
						class: "studeo-content-token-probe inline-flex items-center border px-2.5 py-1 text-xs font-medium"
					}, " Tokens Active ", -1)),
					createVNode(unref(StudeoBadge), { variant: "accent" }, {
						default: withCtx(() => [..._cache[1] || (_cache[1] = [createTextVNode(" Content Ready ", -1)])]),
						_: 1
					}),
					createVNode(unref(StudeoButton), {
						id: "content-primary-probe",
						variant: "primary",
						size: "sm"
					}, {
						default: withCtx(() => [..._cache[2] || (_cache[2] = [createTextVNode(" UI Kit ", -1)])]),
						_: 1
					})
				])]),
				__props.showcases.length > 0 ? (openBlock(), createElementBlock("div", _hoisted_5$1, [(openBlock(true), createElementBlock(Fragment, null, renderList(__props.showcases, (showcase) => {
					return openBlock(), createBlock(unref(StudeoCard), { key: showcase.slug }, {
						default: withCtx(() => [createElementVNode("div", _hoisted_6$1, [
							createElementVNode("div", _hoisted_7$1, [createVNode(unref(StudeoHeading), {
								level: 2,
								size: "md"
							}, {
								default: withCtx(() => [createTextVNode(toDisplayString(showcase.title), 1)]),
								_: 2
							}, 1024), createVNode(unref(StudeoBadge), {
								variant: "neutral",
								size: "sm"
							}, {
								default: withCtx(() => [createTextVNode(toDisplayString(showcase.blueprintKey ?? "freeform"), 1)]),
								_: 2
							}, 1024)]),
							createVNode(unref(StudeoText), { class: "text-sm" }, {
								default: withCtx(() => [createTextVNode(toDisplayString(showcase.summary), 1)]),
								_: 2
							}, 1024),
							createElementVNode("div", null, [createVNode(unref(Link), {
								href: `/content-inertia-vue-gallery/${showcase.slug}`,
								"data-showcase-link": showcase.slug,
								class: "text-sm font-medium underline"
							}, {
								default: withCtx(() => [createTextVNode(" Open " + toDisplayString(showcase.slug) + " showcase ", 1)]),
								_: 2
							}, 1032, ["href", "data-showcase-link"])])
						])]),
						_: 2
					}, 1024);
				}), 128))])) : createCommentVNode("", true),
				createVNode(unref(StudeoCard), null, {
					default: withCtx(() => [createElementVNode("div", _hoisted_8$1, [createElementVNode("div", null, [createVNode(unref(StudeoHeading), {
						level: 2,
						size: "md"
					}, {
						default: withCtx(() => [..._cache[4] || (_cache[4] = [createTextVNode(" Interactive Editor Workspaces ", -1)])]),
						_: 1
					}), createVNode(unref(StudeoText), { class: "text-sm" }, {
						default: withCtx(() => [..._cache[5] || (_cache[5] = [createTextVNode(" Dual-mode live editing, repeatable stamping, and freeform structural authoring. ", -1)])]),
						_: 1
					})]), createElementVNode("div", _hoisted_9$1, [
						createVNode(unref(Link), {
							href: "/content-inertia-vue-gallery/editor/editorial",
							"data-editor-link": "editorial",
							class: "text-sm font-medium underline"
						}, {
							default: withCtx(() => [..._cache[6] || (_cache[6] = [createTextVNode(" Editorial ", -1)])]),
							_: 1
						}),
						createVNode(unref(Link), {
							href: "/content-inertia-vue-gallery/editor/repeatable",
							"data-editor-link": "repeatable",
							class: "text-sm font-medium underline"
						}, {
							default: withCtx(() => [..._cache[7] || (_cache[7] = [createTextVNode(" Repeatable ", -1)])]),
							_: 1
						}),
						createVNode(unref(Link), {
							href: "/content-inertia-vue-gallery/editor/freeform",
							"data-editor-link": "freeform",
							class: "text-sm font-medium underline"
						}, {
							default: withCtx(() => [..._cache[8] || (_cache[8] = [createTextVNode(" Freeform ", -1)])]),
							_: 1
						})
					])])]),
					_: 1
				}),
				createVNode(unref(StudeoCard), null, {
					default: withCtx(() => [createElementVNode("div", _hoisted_10$1, [createElementVNode("table", _hoisted_11$1, [_cache[9] || (_cache[9] = createElementVNode("thead", null, [createElementVNode("tr", { class: "border-b border-(color:--studeo-color-border)" }, [
						createElementVNode("th", { class: "py-2 pr-4 font-semibold" }, " Component "),
						createElementVNode("th", { class: "py-2 pr-4 font-semibold" }, " Tag "),
						createElementVNode("th", { class: "py-2 pr-4 font-semibold" }, " Group "),
						createElementVNode("th", { class: "py-2 pr-4 font-semibold" }, " Mode "),
						createElementVNode("th", { class: "py-2 font-semibold" }, " State ")
					])], -1)), createElementVNode("tbody", null, [(openBlock(true), createElementBlock(Fragment, null, renderList(__props.rows, (row) => {
						return openBlock(), createElementBlock("tr", {
							key: row.key,
							"data-component": row.key,
							class: "border-b border-(color:--studeo-color-border) odd:bg-(--content-surface) even:bg-(--content-surface-subtle)/60"
						}, [
							createElementVNode("td", _hoisted_13$1, toDisplayString(row.key), 1),
							createElementVNode("td", _hoisted_14, toDisplayString(row.tag), 1),
							createElementVNode("td", _hoisted_15, toDisplayString(row.group), 1),
							createElementVNode("td", _hoisted_16, toDisplayString(row.mode), 1),
							createElementVNode("td", _hoisted_17, [createVNode(unref(StudeoBadge), {
								variant: "neutral",
								size: "sm"
							}, {
								default: withCtx(() => [createTextVNode(toDisplayString(row.status), 1)]),
								_: 2
							}, 1024)])
						], 8, _hoisted_12$1);
					}), 128))])])])]),
					_: 1
				})
			]);
		};
	}
});
// resources/js/Pages/Content/Showcase.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1 = { class: "studeo-content-shell mx-auto max-w-5xl space-y-6 px-4 py-8" };
var _hoisted_2 = ["content"];
var _hoisted_3 = { class: "flex flex-wrap items-center justify-between gap-4 border-b border-(color:--studeo-color-border) pb-4" };
var _hoisted_4 = { class: "text-xs font-medium uppercase tracking-wide" };
var _hoisted_5 = { class: "text-2xl font-bold" };
var _hoisted_6 = { class: "mt-1 text-sm" };
var _hoisted_7 = { class: "space-y-4" };
var _hoisted_8 = { class: "text-xl font-semibold" };
var _hoisted_9 = { class: "grid gap-4 md:grid-cols-2" };
var _hoisted_10 = { class: "text-xl font-semibold" };
var _hoisted_11 = { class: "text-xl font-semibold" };
var _hoisted_12 = { class: "grid gap-4 md:grid-cols-2" };
var _hoisted_13 = { class: "flex items-start justify-between gap-4" };
// resources/js/index.ts
var contentPages = {
	EditorShowcase: EditorShowcase_default,
	Gallery: Gallery_default,
	Showcase: /* @__PURE__ */ defineComponent({
		__name: "Showcase",
		props: {
			document: {},
			editable: { type: Boolean },
			archetype: {},
			summary: {},
			title: {},
			robots: {}
		},
		setup(__props) {
			const props = __props;
			const ResourceBadge = (badgeProps) => {
				const code = String(badgeProps.payload?.code ?? "");
				const tier = String(badgeProps.payload?.tier ?? "");
				return h("span", {
					"data-resource-badge": code,
					class: "inline-flex items-center gap-1 rounded border border-(color:--studeo-color-border) px-2 py-0.5 text-xs font-semibold"
				}, [h("span", code), tier !== "" ? h("span", tier) : null]);
			};
			provide(CONTENT_RENDERERS_KEY, { blocks: { resource_badge: ResourceBadge } });
			const pillarsSection = computed(() => findSection(props.document, "pillars"));
			const highlightsSection = computed(() => findSection(props.document, "highlights"));
			const tracksSection = computed(() => findSection(props.document, "tracks"));
			return (_ctx, _cache) => {
				return openBlock(), createElementBlock("div", _hoisted_1, [
					createVNode(unref(Head), { title: __props.title }, {
						default: withCtx(() => [createElementVNode("meta", {
							"head-key": "robots",
							name: "robots",
							content: __props.robots
						}, null, 8, _hoisted_2)]),
						_: 1
					}, 8, ["title"]),
					createElementVNode("div", _hoisted_3, [createElementVNode("div", null, [
						createElementVNode("p", _hoisted_4, toDisplayString(__props.summary.blueprintKey ?? "freeform"), 1),
						createElementVNode("h1", _hoisted_5, toDisplayString(__props.summary.title), 1),
						createElementVNode("p", _hoisted_6, toDisplayString(__props.summary.summary), 1)
					]), createVNode(unref(Link), {
						href: "/content-inertia-vue-gallery",
						class: "text-sm font-medium underline"
					}, {
						default: withCtx(() => [..._cache[0] || (_cache[0] = [createTextVNode(" All showcases ", -1)])]),
						_: 1
					})]),
					__props.archetype === "fluxnrg" ? (openBlock(), createBlock(ContentDocument_default, {
						key: 0,
						document: __props.document,
						editable: __props.editable,
						class: "space-y-8"
					}, {
						default: withCtx(() => [createVNode(ContentSection_default, {
							"section-key": "hero",
							class: "rounded-lg border border-(color:--studeo-color-border) p-6"
						}, {
							default: withCtx(() => [createVNode(ContentArticle_default, {
								path: "hero.intro",
								class: "grid gap-6 md:grid-cols-2"
							}, {
								default: withCtx(() => [createElementVNode("div", _hoisted_7, [createVNode(ContentSlot_default, {
									name: "main",
									class: "space-y-3"
								}), createVNode(ContentSlot_default, { name: "actions" })]), createVNode(ContentSlot_default, { name: "media" })]),
								_: 1
							})]),
							_: 1
						}), createVNode(ContentSection_default, {
							"section-key": "pillars",
							class: "space-y-4"
						}, {
							default: withCtx(() => [createElementVNode("h2", _hoisted_8, toDisplayString(pillarsSection.value?.heading), 1), createElementVNode("div", _hoisted_9, [(openBlock(true), createElementBlock(Fragment, null, renderList(pillarsSection.value?.articles ?? [], (pillar) => {
								return openBlock(), createBlock(ContentArticle_default, {
									key: pillar.id,
									article: pillar,
									class: "rounded-lg border border-(color:--studeo-color-border) p-4"
								}, {
									default: withCtx(() => [createVNode(ContentSlot_default, {
										name: "default",
										class: "space-y-3"
									})]),
									_: 1
								}, 8, ["article"]);
							}), 128))])]),
							_: 1
						})]),
						_: 1
					}, 8, ["document", "editable"])) : __props.archetype === "kjkce" ? (openBlock(), createBlock(ContentDocument_default, {
						key: 1,
						document: __props.document,
						editable: __props.editable,
						class: "space-y-8"
					}, {
						default: withCtx(() => [
							createVNode(ContentSection_default, {
								"section-key": "overview",
								class: "rounded-lg border border-(color:--studeo-color-border) p-6"
							}, {
								default: withCtx(() => [createVNode(ContentArticle_default, { path: "overview.welcome" }, {
									default: withCtx(() => [createVNode(ContentSlot_default, {
										name: "default",
										class: "space-y-3"
									})]),
									_: 1
								})]),
								_: 1
							}),
							createVNode(ContentSection_default, {
								"section-key": "academics",
								class: "rounded-lg border border-(color:--studeo-color-border) p-6"
							}, {
								default: withCtx(() => [createVNode(ContentArticle_default, {
									path: "academics.curriculum",
									class: "grid gap-6 md:grid-cols-2"
								}, {
									default: withCtx(() => [createVNode(ContentSlot_default, {
										name: "main",
										class: "space-y-3"
									}), createVNode(ContentSlot_default, { name: "media" })]),
									_: 1
								})]),
								_: 1
							}),
							createVNode(ContentSection_default, {
								"section-key": "highlights",
								class: "space-y-4"
							}, {
								default: withCtx(() => [createElementVNode("h2", _hoisted_10, toDisplayString(highlightsSection.value?.heading), 1), (openBlock(true), createElementBlock(Fragment, null, renderList(highlightsSection.value?.articles ?? [], (highlight) => {
									return openBlock(), createBlock(ContentArticle_default, {
										key: highlight.id,
										article: highlight,
										class: "rounded-lg border border-(color:--studeo-color-border) p-4"
									}, {
										default: withCtx(() => [createVNode(ContentSlot_default, { name: "default" })]),
										_: 1
									}, 8, ["article"]);
								}), 128))]),
								_: 1
							})
						]),
						_: 1
					}, 8, ["document", "editable"])) : __props.archetype === "pmctquest" ? (openBlock(), createBlock(ContentDocument_default, {
						key: 2,
						document: __props.document,
						editable: __props.editable,
						class: "space-y-8"
					}, {
						default: withCtx(() => [createVNode(ContentSection_default, {
							"section-key": "overview",
							class: "rounded-lg border border-(color:--studeo-color-border) p-6"
						}, {
							default: withCtx(() => [createVNode(ContentArticle_default, {
								path: "overview.summary",
								class: "space-y-4"
							}, {
								default: withCtx(() => [createVNode(ContentSlot_default, { name: "main" }), createVNode(ContentSlot_default, { name: "actions" })]),
								_: 1
							})]),
							_: 1
						}), createVNode(ContentSection_default, {
							"section-key": "tracks",
							class: "space-y-4"
						}, {
							default: withCtx(() => [createElementVNode("h2", _hoisted_11, toDisplayString(tracksSection.value?.heading), 1), createElementVNode("div", _hoisted_12, [(openBlock(true), createElementBlock(Fragment, null, renderList(tracksSection.value?.articles ?? [], (track) => {
								return openBlock(), createBlock(ContentArticle_default, {
									key: track.id,
									article: track,
									class: "rounded-lg border border-(color:--studeo-color-border) p-4"
								}, {
									default: withCtx(() => [createElementVNode("div", _hoisted_13, [createVNode(ContentSlot_default, {
										name: "main",
										class: "space-y-3"
									}), createVNode(ContentSlot_default, { name: "aside" })])]),
									_: 1
								}, 8, ["article"]);
							}), 128))])]),
							_: 1
						})]),
						_: 1
					}, 8, ["document", "editable"])) : (openBlock(), createBlock(ContentDocument_default, {
						key: 3,
						document: __props.document,
						editable: __props.editable,
						class: "space-y-8"
					}, null, 8, ["document", "editable"]))
				]);
			};
		}
	})
};
function resolveContentPage(name, prefix = "Content/") {
	const normalizedPrefix = prefix.endsWith("/") ? prefix : `${prefix}/`;
	const page = contentPages[name.startsWith(normalizedPrefix) ? name.slice(normalizedPrefix.length) : name];
	if (page === void 0) throw new Error(`Unknown Content page [${name}].`);
	return page;
}
export { CONTENT_ARTICLE_KEY, CONTENT_CONTEXT_KEY, CONTENT_RENDERERS_KEY, CONTENT_SECTION_KEY, ContentApiError, ContentArticle_default as ContentArticle, ContentBlock_default as ContentBlock, ContentCta_default as ContentCta, ContentDocument_default as ContentDocument, ContentDraftBar_default as ContentDraftBar, ContentEmbed_default as ContentEmbed, ContentFocalPicker_default as ContentFocalPicker, ContentImage_default as ContentImage, ContentInlineText_default as ContentInlineText, ContentInspectorDrawer_default as ContentInspectorDrawer, ContentLightboxDialog_default as ContentLightboxDialog, ContentList_default as ContentList, ContentListItems_default as ContentListItems, ContentSanitizedHtml_default as ContentSanitizedHtml, ContentSection_default as ContentSection, ContentSlot_default as ContentSlot, ContentStructuralInspectorDrawer_default as ContentStructuralInspectorDrawer, ContentText_default as ContentText, DEFAULT_CONTENT_ENDPOINTS, EMPTY_EDITABLE_FIELDS_MAP, EMPTY_MEDIA_REQUIREMENTS_MAP, allowedBlockTypesForSection, allowedOptionsForField, canCreateListItem, canEditBlockInSection, canManageArticle, canManageSection, contentPages, createContentClient, defaultPayloadForBlockType, filterPayloadByAllowedFields, findArticle, findArticleById, findBlock, findBlockById, findBlocksInSlot, findSection, findSectionById, flattenListItems, focalObjectPosition, hasArticleEditableFields, hasSectionEditableFields, isActiveDraftEditing, isFieldEditable, normalizeEditableFieldsMap, normalizeListVariant, normalizeMediaRequirementsMap, resolveArticleEditableFields, resolveBlockEditableFields, resolveContentPage, resolveListItemEditableFields, resolveMediaRequirement, resolveSectionCapabilities, resolveSectionEditableFields, resolveSectionPolicy, safeContentUrl, useContentArticle, useContentDocument, useContentRenderers, useContentSection };
