import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { BASE_URL } from '../../constant';

export const adminApi = createApi({
  reducerPath: 'adminApi',
  baseQuery: fetchBaseQuery({
    baseUrl: BASE_URL,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('token');
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: [
    'Overview',
    'Audit',
    'Artists',
    'Applications',
    'AdminMedia',
    'Plans',
    'Subscriptions',
    'Products',
    'Orders',
    'Users',
    'Playlists',
    'Albums',
    'AdminAlbums',
    'PushStats',
    'Broadcasts',
    'HeroBanners',
    'RadioStations',
    'Ops',
    'Merchandising',
    'Coupons',
    'Couriers',
    'StoreSettings',
    'PlatformSettings',
    'Diagnostics',
    'BackendLogs',
    'Reviews',
    'Sessions',
    'Reports',
    'SupportMessages',
  ],
  endpoints: (builder) => ({
    // Dashboard & Overview
    getOverview: builder.query({
      query: () => '/admin/overview',
      providesTags: ['Overview'],
      transformResponse: (res) => res.data,
    }),
    getAuditLogs: builder.query({
      query: (params = {}) => {
        if (!params || typeof params !== 'object') return '/admin/audit';
        const sp = new URLSearchParams();
        if (params.page) sp.append('page', params.page);
        if (params.limit) sp.append('limit', params.limit);
        if (params.action && params.action !== 'all') sp.append('action', params.action);
        if (params.targetType && params.targetType !== 'all') sp.append('targetType', params.targetType);
        if (params.search) sp.append('search', params.search);
        if (params.startDate) sp.append('startDate', params.startDate);
        if (params.endDate) sp.append('endDate', params.endDate);
        const qs = sp.toString();
        return `/admin/audit${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['Audit'],
      transformResponse: (res) => res.data,
    }),

    // YouTube Studio / Spotify Grade Analytics Engine
    getAnalyticsOverview: builder.query({
      query: ({ window = '28d' } = {}) => `/admin/analytics/overview?window=${window}`,
      providesTags: ['Overview', 'AdminMedia', 'Orders', 'Users'],
      transformResponse: (res) => res.data,
    }),
    getAnalyticsMedia: builder.query({
      query: (params = {}) => {
        const sp = new URLSearchParams();
        if (params.window) sp.append('window', params.window);
        if (params.search) sp.append('search', params.search);
        if (params.type && params.type !== 'all') sp.append('type', params.type);
        if (params.visibility && params.visibility !== 'all') sp.append('visibility', params.visibility);
        if (params.sortBy) sp.append('sortBy', params.sortBy);
        if (params.sortOrder) sp.append('sortOrder', params.sortOrder);
        if (params.page) sp.append('page', params.page);
        if (params.limit) sp.append('limit', params.limit);
        const qs = sp.toString();
        return `/admin/analytics/media${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['AdminMedia'],
      transformResponse: (res) => res.data,
    }),
    getAnalyticsArtists: builder.query({
      query: (params = {}) => {
        const sp = new URLSearchParams();
        if (params.window) sp.append('window', params.window);
        if (params.search) sp.append('search', params.search);
        if (params.sortBy) sp.append('sortBy', params.sortBy);
        if (params.sortOrder) sp.append('sortOrder', params.sortOrder);
        if (params.page) sp.append('page', params.page);
        if (params.limit) sp.append('limit', params.limit);
        const qs = sp.toString();
        return `/admin/analytics/artists${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['Artists', 'AdminMedia'],
      transformResponse: (res) => res.data,
    }),
    getAnalyticsArtistDetail: builder.query({
      query: (arg) => {
        const artistId = typeof arg === 'object' ? arg?.id : arg;
        const win = typeof arg === 'object' ? arg?.window : undefined;
        return `/admin/analytics/artists/${artistId}${win ? `?window=${win}` : ''}`;
      },
      providesTags: ['Artists', 'AdminMedia', 'Orders'],
      transformResponse: (res) => res.data,
    }),
    getAnalyticsRadio: builder.query({
      query: ({ window = '28d' } = {}) => `/admin/analytics/radio?window=${window}`,
      providesTags: ['RadioStations'],
      transformResponse: (res) => res.data,
    }),
    getAnalyticsMediaDetail: builder.query({
      query: (id) => `/admin/analytics/media/${id}`,
      providesTags: ['AdminMedia'],
      transformResponse: (res) => res.data,
    }),
    getAnalyticsAlbums: builder.query({
      query: (params = {}) => {
        const sp = new URLSearchParams();
        if (params.window) sp.append('window', params.window);
        if (params.search) sp.append('search', params.search);
        if (params.albumType && params.albumType !== 'all') sp.append('albumType', params.albumType);
        if (params.sortBy) sp.append('sortBy', params.sortBy);
        if (params.sortOrder) sp.append('sortOrder', params.sortOrder);
        if (params.page) sp.append('page', params.page);
        if (params.limit) sp.append('limit', params.limit);
        const qs = sp.toString();
        return `/admin/analytics/albums${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['AdminAlbums', 'Albums', 'AdminMedia'],
      transformResponse: (res) => res.data,
    }),
    getAnalyticsAlbumDetail: builder.query({
      query: (arg) => {
        const albumId = typeof arg === 'object' ? arg?.id : arg;
        const win = typeof arg === 'object' ? arg?.window : undefined;
        return `/admin/analytics/albums/${albumId}${win ? `?window=${win}` : ''}`;
      },
      providesTags: ['AdminAlbums', 'Albums', 'AdminMedia'],
      transformResponse: (res) => res.data,
    }),
    getAnalyticsAudience: builder.query({
      query: ({ window = '28d' } = {}) => `/admin/analytics/audience?window=${window}`,
      providesTags: ['Users', 'Plans'],
      transformResponse: (res) => res.data,
    }),
    getAnalyticsCommerce: builder.query({
      query: ({ window = '28d' } = {}) => `/admin/analytics/commerce?window=${window}`,
      providesTags: ['Orders', 'Coupons', 'Plans'],
      transformResponse: (res) => res.data,
    }),
    getAnalyticsFinance: builder.query({
      query: ({ window = '28d' } = {}) => `/admin/analytics/finance?window=${window}`,
      providesTags: ['Orders', 'Coupons', 'Plans'],
      transformResponse: (res) => res.data,
    }),

    // Artists Management
    getAdminArtists: builder.query({
      query: () => '/admin/artists',
      providesTags: ['Artists'],
      transformResponse: (res) => res.data,
    }),
    getAllArtists: builder.query({
      query: () => '/artist',
      providesTags: ['Artists'],
      transformResponse: (res) => res.data,
    }),
    createArtist: builder.mutation({
      query: (data) => ({
        url: '/artist',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Artists', 'Overview'],
    }),
    updateArtist: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/admin/artists/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Artists', 'Overview'],
    }),
    deleteArtist: builder.mutation({
      query: (id) => ({
        url: `/admin/artists/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Artists', 'Overview'],
    }),
    suspendArtist: builder.mutation({
      query: ({ id, note }) => ({
        url: `/admin/artists/${id}/suspend`,
        method: 'POST',
        body: { note },
      }),
      invalidatesTags: ['Artists', 'Overview', 'AdminMedia'],
    }),
    activateArtist: builder.mutation({
      query: (id) => ({
        url: `/admin/artists/${id}/activate`,
        method: 'POST',
      }),
      invalidatesTags: ['Artists', 'Overview', 'AdminMedia'],
    }),
    linkArtistOwner: builder.mutation({
      query: ({ id, email, note }) => ({
        url: `/admin/artists/${id}/link-owner`,
        method: 'POST',
        body: { email, note },
      }),
      invalidatesTags: ['Artists', 'Users'],
    }),
    getArtistAvatarPresignedUrl: builder.mutation({
      query: ({ filename, contentType }) => ({
        url: '/admin/artists/avatar-presigned',
        method: 'POST',
        body: { filename, contentType },
      }),
    }),

    // Artist Verification Applications
    getArtistApplications: builder.query({
      query: (status = 'pending') => `/studio/applications?status=${status}`,
      providesTags: ['Applications'],
      transformResponse: (res) => res.data,
    }),
    reviewArtistApplication: builder.mutation({
      query: ({ id, decision, revision, note }) => ({
        url: `/studio/applications/${id}/review`,
        method: 'POST',
        body: { decision, revision, note },
      }),
      invalidatesTags: ['Applications', 'Artists', 'Overview'],
    }),

    // Media Moderation & Admin Media
    getAdminMedia: builder.query({
      query: (params = {}) => {
        const queryParams = new URLSearchParams();
        if (params.page) queryParams.set('page', params.page);
        if (params.limit) queryParams.set('limit', params.limit);
        if (params.status && params.status !== 'all') queryParams.set('status', params.status);
        if (params.transcodingStatus && params.transcodingStatus !== 'all') {
          queryParams.set('transcodingStatus', params.transcodingStatus);
        }
        if (params.type && params.type !== 'all') queryParams.set('type', params.type);
        if (params.genre && params.genre !== 'all') queryParams.set('genre', params.genre);
        if (params.isPremium !== undefined && params.isPremium !== 'all' && params.isPremium !== '') {
          queryParams.set('isPremium', params.isPremium);
        }
        if (params.visibility && params.visibility !== 'all') {
          queryParams.set('visibility', params.visibility);
        }
        if (params.search && params.search.trim()) queryParams.set('search', params.search.trim());
        if (params.startDate) queryParams.set('startDate', params.startDate);
        if (params.endDate) queryParams.set('endDate', params.endDate);
        if (params.minDuration) queryParams.set('minDuration', params.minDuration);
        if (params.maxDuration) queryParams.set('maxDuration', params.maxDuration);
        if (params.sortBy) queryParams.set('sortBy', params.sortBy.toLowerCase());
        const qs = queryParams.toString();
        return `/admin/media${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['AdminMedia'],
      transformResponse: (res) => {
        const items = Array.isArray(res?.data) ? [...res.data] : [];
        items.total = res?.total ?? items.length;
        items.totalPages = res?.totalPages ?? 1;
        items.page = res?.page ?? 1;
        items.counts = res?.counts ?? {
          all: items.length,
          live: items.filter((x) => x.isPublished).length,
          ready: items.filter((x) => !x.isPublished && x.transcodingStatus === 'completed').length,
          transcoding: items.filter((x) => x.transcodingStatus === 'processing').length,
          failed: items.filter((x) => x.transcodingStatus === 'failed').length,
        };
        return items;
      },
    }),
    getAdminMediaById: builder.query({
      query: (id) => `/admin/media/${id}`,
      providesTags: ['AdminMedia'],
      transformResponse: (res) => res.data,
    }),
    updateAdminMedia: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `/admin/media/${id}`,
        method: 'PATCH',
        body: patch,
      }),
      invalidatesTags: ['AdminMedia'],
    }),
    deleteAdminMedia: builder.mutation({
      query: (arg) => {
        const id = typeof arg === 'object' ? arg.id : arg;
        const permanent = typeof arg === 'object' && arg.permanent;
        return {
          url: `/admin/media/${id}${permanent ? '?permanent=true' : ''}`,
          method: 'DELETE',
        };
      },
      invalidatesTags: ['AdminMedia', 'Overview'],
    }),
    restoreAdminMedia: builder.mutation({
      query: (id) => ({
        url: `/admin/media/${id}/restore`,
        method: 'POST',
      }),
      invalidatesTags: ['AdminMedia', 'Overview'],
    }),
    reconcileAdminMedia: builder.mutation({
      query: () => ({
        url: '/admin/media/reconcile',
        method: 'POST',
      }),
      invalidatesTags: ['AdminMedia'],
    }),
    bulkAdminMedia: builder.mutation({
      query: (body) => ({
        url: '/admin/media/bulk',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['AdminMedia', 'Overview', 'Audit'],
    }),
    retryTranscodeMedia: builder.mutation({
      query: (id) => ({
        url: `/admin/media/${id}/retry-transcode`,
        method: 'POST',
      }),
      invalidatesTags: ['AdminMedia'],
    }),
    getAdminMediaPreview: builder.query({
      query: (id) => `/admin/media/${id}/preview`,
      transformResponse: (res) => res.data,
    }),
    reviewMedia: builder.mutation({
      query: ({ id, decision, revision = 1, note = '', isPremium, downloadEnabled }) => ({
        url: `/studio/reviews/${id}`,
        method: 'POST',
        body: {
          decision,
          revision: Number(revision) || 1,
          note: note || (decision === 'approved' ? 'Approved by admin' : 'Requires revision'),
          ...(isPremium !== undefined ? { isPremium } : {}),
          ...(downloadEnabled !== undefined ? { downloadEnabled } : {}),
        },
      }),
      invalidatesTags: ['AdminMedia', 'Overview'],
    }),
    announceMedia: builder.mutation({
      query: (id) => ({
        url: `/admin/media/${id}/announce`,
        method: 'POST',
      }),
    }),

    // Subscription Plans
    getPlans: builder.query({
      query: () => '/admin/plans',
      providesTags: ['Plans'],
      transformResponse: (res) => res.data,
    }),
    createPlan: builder.mutation({
      query: (planData) => ({
        url: '/admin/plans',
        method: 'POST',
        body: planData,
      }),
      invalidatesTags: ['Plans'],
    }),
    updatePlan: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `/admin/plans/${id}`,
        method: 'PUT',
        body: patch,
      }),
      invalidatesTags: ['Plans'],
    }),
    seedDefaultPlans: builder.mutation({
      query: () => ({
        url: '/admin/plans/seed-defaults',
        method: 'POST',
      }),
      invalidatesTags: ['Plans', 'Audit'],
      transformResponse: (res) => res,
    }),

    // Subscribers & Subscription Transactions
    getAdminSubscriptions: builder.query({
      query: (params = {}) => {
        const sp = new URLSearchParams();
        if (params.status && params.status !== 'all') sp.set('status', params.status);
        if (params.tier && params.tier !== 'all') sp.set('tier', params.tier);
        if (params.provider && params.provider !== 'all') sp.set('provider', params.provider);
        if (params.search && params.search.trim()) sp.set('search', params.search.trim());
        if (params.page) sp.set('page', params.page);
        if (params.limit) sp.set('limit', params.limit);
        const qs = sp.toString();
        return `/admin/subscriptions${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['Subscriptions'],
      transformResponse: (res) => res.data,
    }),
    getAdminUserSubscriptionHistory: builder.query({
      query: (userId) => `/admin/subscriptions/${userId}`,
      providesTags: ['Subscriptions'],
      transformResponse: (res) => res.data,
    }),
    grantAdminSubscription: builder.mutation({
      query: (body) => ({
        url: '/admin/subscriptions/grant',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Subscriptions', 'Audit'],
      transformResponse: (res) => res,
    }),
    updateAdminSubscriptionStatus: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/subscriptions/${id}/status`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Subscriptions', 'Audit'],
      transformResponse: (res) => res,
    }),
    getAdminSubscriptionTransactions: builder.query({
      query: (params = {}) => {
        const sp = new URLSearchParams();
        if (params.eventType && params.eventType !== 'all') sp.set('eventType', params.eventType);
        if (params.provider && params.provider !== 'all') sp.set('provider', params.provider);
        if (params.status && params.status !== 'all') sp.set('status', params.status);
        if (params.search && params.search.trim()) sp.set('search', params.search.trim());
        if (params.page) sp.set('page', params.page);
        if (params.limit) sp.set('limit', params.limit);
        const qs = sp.toString();
        return `/admin/subscription-transactions${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['Subscriptions'],
      transformResponse: (res) => res.data,
    }),

    // Store & Products
    getProducts: builder.query({
      query: (params = {}) => {
        if (!params || typeof params !== 'object') return '/admin/products';
        const sp = new URLSearchParams();
        if (params.category && params.category !== 'All') sp.append('category', params.category);
        if (params.artist) sp.append('artist', params.artist);
        if (params.search && params.search.trim()) sp.append('search', params.search.trim());
        const qs = sp.toString();
        return `/admin/products${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['Products'],
      transformResponse: (res) => res.data,
    }),
    createProduct: builder.mutation({
      query: (productData) => ({
        url: '/admin/products',
        method: 'POST',
        body: productData,
      }),
      invalidatesTags: ['Products'],
    }),
    updateProduct: builder.mutation({
      query: ({ id, updatedAt, ...patch }) => ({
        url: `/admin/products/${id}`,
        method: 'PATCH',
        body: { updatedAt, ...patch },
      }),
      invalidatesTags: ['Products'],
    }),
    deleteProduct: builder.mutation({
      query: (id) => ({
        url: `/admin/products/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Products'],
    }),
    getProductImagePresignedUrl: builder.mutation({
      query: ({ filename, contentType }) => ({
        url: '/admin/products/image-presigned',
        method: 'POST',
        body: { filename, contentType },
      }),
    }),

    // Orders & Fulfillment
    getOrders: builder.query({
      query: (params = {}) => {
        if (!params || typeof params !== 'object') return '/admin/orders';
        const sp = new URLSearchParams();
        if (params.status && params.status !== 'all') sp.append('status', params.status);
        if (params.search && params.search.trim()) sp.append('search', params.search.trim());
        const qs = sp.toString();
        return `/admin/orders${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['Orders'],
      transformResponse: (res) => res.data,
    }),
    getOrderById: builder.query({
      query: (id) => `/admin/orders/${id}`,
      providesTags: (result, error, id) => [{ type: 'Orders', id }],
      transformResponse: (res) => res.data,
    }),
    fulfillOrder: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `/admin/orders/${id}`,
        method: 'PATCH',
        body: patch,
      }),
      invalidatesTags: ['Orders', 'Overview', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    addOrderTrackingEvent: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/orders/${id}/tracking-event`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Orders', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    dispatchOrderCourier: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/orders/${id}/dispatch-courier`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Orders', 'Overview', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    getCouriers: builder.query({
      query: () => '/admin/couriers',
      providesTags: ['Couriers'],
      transformResponse: (res) => res.data || [],
    }),
    upsertCourier: builder.mutation({
      query: ({ providerKey, ...body }) => ({
        url: `/admin/couriers/${providerKey}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Couriers'],
      transformResponse: (res) => res.data,
    }),
    testCourier: builder.mutation({
      query: (providerKey) => ({
        url: `/admin/couriers/${providerKey}/test`,
        method: 'POST',
      }),
      invalidatesTags: ['Couriers'],
      transformResponse: (res) => res.data,
    }),
    deleteCourier: builder.mutation({
      query: (providerKey) => ({
        url: `/admin/couriers/${providerKey}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Couriers'],
      transformResponse: (res) => res.data,
    }),
    getStoreSettings: builder.query({
      query: () => '/admin/store-settings',
      providesTags: ['StoreSettings'],
      transformResponse: (res) => res.data,
    }),
    updateStoreSettings: builder.mutation({
      query: (body) => ({
        url: '/admin/store-settings',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['StoreSettings', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    notifyOrder: builder.mutation({
      query: (id) => ({
        url: `/admin/orders/${id}/notify`,
        method: 'POST',
      }),
    }),
    getOrderInvoice: builder.query({
      query: (id) => `/admin/orders/${id}/invoice`,
      transformResponse: (res) => res.data,
    }),
    sendOrderInvoice: builder.mutation({
      query: (id) => ({
        url: `/admin/orders/${id}/send-invoice`,
        method: 'POST',
      }),
    }),

    // Users
    getUsers: builder.query({
      query: () => '/admin/users',
      providesTags: ['Users'],
      transformResponse: (res) => res.data,
    }),
    getUsersDirectory: builder.query({
      query: (params = {}) => {
        const sp = new URLSearchParams();
        if (params.search && params.search.trim()) sp.set('search', params.search.trim());
        if (params.role && params.role !== 'all') sp.set('role', params.role);
        if (params.status && params.status !== 'all') sp.set('status', params.status);
        if (params.verified && params.verified !== 'all') sp.set('verified', params.verified);
        if (params.sort) sp.set('sort', params.sort);
        if (params.page) sp.set('page', String(params.page));
        if (params.limit) sp.set('limit', String(params.limit));
        const qs = sp.toString();
        return `/admin/users/directory${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['Users'],
      transformResponse: (res) => res.data,
    }),
    getUserDetail: builder.query({
      query: (id) => `/admin/users/${id}`,
      providesTags: ['Users'],
      transformResponse: (res) => res.data,
    }),
    updateUser: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `/admin/users/${id}`,
        method: 'PATCH',
        body: patch,
      }),
      invalidatesTags: ['Users', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    revokeUserSessions: builder.mutation({
      query: (id) => ({
        url: `/admin/users/${id}/revoke-sessions`,
        method: 'POST',
      }),
      invalidatesTags: ['Users', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    deleteAdminUser: builder.mutation({
      query: (id) => ({
        url: `/admin/users/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Users', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    restoreAdminUser: builder.mutation({
      query: (id) => ({
        url: `/admin/users/${id}/restore`,
        method: 'POST',
      }),
      invalidatesTags: ['Users', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    purgeAdminUser: builder.mutation({
      query: (id) => ({
        url: `/admin/users/${id}/purge`,
        method: 'POST',
      }),
      invalidatesTags: ['Users', 'Audit'],
      transformResponse: (res) => res.data,
    }),

    // Playlists (Media Library)
    getUserPlaylists: builder.query({
      query: (params = {}) => {
        const queryParams = new URLSearchParams();
        if (params.visibility) queryParams.set('visibility', params.visibility);
        if (params.creatorType) queryParams.set('creatorType', params.creatorType);
        const qs = queryParams.toString();
        return `/media-library/playlists${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['Playlists'],
      transformResponse: (res) => res.data,
    }),
    getPlaylistById: builder.query({
      query: (id) => `/media-library/playlists/${id}`,
      providesTags: ['Playlists'],
      transformResponse: (res) => res.data,
    }),
    createPlaylist: builder.mutation({
      query: (data) => ({
        url: '/media-library/playlists',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Playlists'],
    }),
    updatePlaylist: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/media-library/playlists/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Playlists'],
    }),
    addMediaToPlaylist: builder.mutation({
      query: ({ playlistId, mediaId }) => ({
        url: `/media-library/playlists/${playlistId}/add-media`,
        method: 'POST',
        body: { mediaId },
      }),
      invalidatesTags: ['Playlists'],
    }),
    removeMediaFromPlaylist: builder.mutation({
      query: ({ playlistId, mediaId }) => ({
        url: `/media-library/playlists/${playlistId}/remove-media`,
        method: 'POST',
        body: { mediaId },
      }),
      invalidatesTags: ['Playlists'],
    }),
    deletePlaylist: builder.mutation({
      query: (id) => ({
        url: `/media-library/playlists/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Playlists'],
    }),
    getPlaylistCoverPresignedUrl: builder.mutation({
      query: ({ filename, contentType }) => ({
        url: '/media-library/playlists/cover-upload',
        method: 'POST',
        body: { filename, contentType },
      }),
      transformResponse: (res) => res.data || res,
    }),

    // Albums, EPs, Singles & Compilations (Studio Builder + Admin Review Queue)
    getStudioAlbums: builder.query({
      query: () => '/studio/albums',
      providesTags: ['Albums'],
      transformResponse: (res) => res.data,
    }),
    getStudioAlbumById: builder.query({
      query: (id) => `/studio/albums/${id}`,
      providesTags: (_res, _err, id) => ['Albums', { type: 'Albums', id }],
      transformResponse: (res) => res.data,
    }),
    getAlbumCoverPresignedUrl: builder.mutation({
      query: ({ filename, contentType }) => ({
        url: '/studio/albums/cover-upload',
        method: 'POST',
        body: { filename, contentType },
      }),
      transformResponse: (res) => res.data || res,
    }),
    createStudioAlbum: builder.mutation({
      query: (data) => ({
        url: '/studio/albums',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Albums', 'AdminAlbums', 'Overview'],
      transformResponse: (res) => res.data,
    }),
    updateStudioAlbum: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `/studio/albums/${id}`,
        method: 'PATCH',
        body: patch,
      }),
      invalidatesTags: (_res, _err, { id }) => ['Albums', 'AdminAlbums', { type: 'Albums', id }],
      transformResponse: (res) => res.data,
    }),
    addTracksToAlbum: builder.mutation({
      query: ({ id, mediaIds, discNumber = 1 }) => ({
        url: `/studio/albums/${id}/tracks`,
        method: 'POST',
        body: { mediaIds, discNumber },
      }),
      invalidatesTags: (_res, _err, { id }) => [
        'Albums',
        'AdminAlbums',
        'AdminMedia',
        { type: 'Albums', id },
      ],
      transformResponse: (res) => res.data,
    }),
    reorderAlbumTracks: builder.mutation({
      query: ({ id, tracks }) => ({
        url: `/studio/albums/${id}/tracks/reorder`,
        method: 'PATCH',
        body: { tracks },
      }),
      invalidatesTags: (_res, _err, { id }) => ['Albums', 'AdminAlbums', { type: 'Albums', id }],
      transformResponse: (res) => res.data,
    }),
    removeTrackFromAlbum: builder.mutation({
      query: ({ id, mediaId }) => ({
        url: `/studio/albums/${id}/tracks/${mediaId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_res, _err, { id }) => [
        'Albums',
        'AdminAlbums',
        'AdminMedia',
        { type: 'Albums', id },
      ],
      transformResponse: (res) => res.data,
    }),
    submitStudioAlbum: builder.mutation({
      query: ({ id, publishNow = true }) => ({
        url: `/studio/albums/${id}/submit`,
        method: 'POST',
        body: { publishNow },
      }),
      invalidatesTags: (_res, _err, { id }) => [
        'Albums',
        'AdminAlbums',
        'AdminMedia',
        'Overview',
        { type: 'Albums', id },
      ],
      transformResponse: (res) => res.data,
    }),
    withdrawStudioAlbum: builder.mutation({
      query: (id) => ({
        url: `/studio/albums/${id}/withdraw`,
        method: 'POST',
      }),
      invalidatesTags: ['Albums', 'AdminAlbums', 'Overview'],
    }),
    deleteStudioAlbum: builder.mutation({
      query: (id) => ({
        url: `/studio/albums/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Albums', 'AdminAlbums', 'AdminMedia', 'Overview'],
    }),
    getAdminAlbums: builder.query({
      query: (params = {}) => {
        const sp = new URLSearchParams();
        if (params.status && params.status !== 'all') sp.set('status', params.status);
        if (params.page) sp.set('page', params.page);
        const qs = sp.toString();
        return `/admin/albums${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['AdminAlbums'],
      transformResponse: (res) => res.data,
    }),
    getAdminAlbumById: builder.query({
      query: (id) => `/admin/albums/${id}`,
      providesTags: (_res, _err, id) => ['AdminAlbums', { type: 'AdminAlbums', id }],
      transformResponse: (res) => res.data,
    }),
    reviewAdminAlbum: builder.mutation({
      query: ({
        id,
        decision,
        revision = 0,
        note = '',
        isPremium,
        downloadEnabled,
        trackSettings,
      }) => ({
        url: `/admin/albums/${id}/review`,
        method: 'POST',
        body: {
          decision,
          revision: Number.isInteger(Number(revision)) ? Number(revision) : 0,
          note: note || (decision === 'approved' ? 'Approved by administrator' : 'Requires revision'),
          ...(isPremium !== undefined ? { isPremium } : {}),
          ...(downloadEnabled !== undefined ? { downloadEnabled } : {}),
          ...(Array.isArray(trackSettings) ? { trackSettings } : {}),
        },
      }),
      invalidatesTags: ['AdminAlbums', 'Albums', 'AdminMedia', 'Overview', 'Audit'],
    }),

    // Push Broadcasts & Device Stats
    getPushStats: builder.query({
      query: () => '/admin/push-stats',
      providesTags: ['PushStats'],
      transformResponse: (res) => res.data,
    }),
    estimatePushReach: builder.mutation({
      query: (body) => ({
        url: '/admin/push/estimate',
        method: 'POST',
        body,
      }),
      transformResponse: (res) => res.data,
    }),
    getBroadcasts: builder.query({
      query: () => '/admin/broadcasts',
      providesTags: ['Broadcasts'],
      transformResponse: (res) => res.data,
    }),
    getBroadcastDetails: builder.query({
      query: (eventKey) => `/admin/broadcasts/${encodeURIComponent(eventKey)}/details`,
      transformResponse: (res) => res.data,
    }),
    sendBroadcast: builder.mutation({
      query: (data) => ({
        url: '/admin/broadcast',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Broadcasts', 'PushStats', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    cancelBroadcast: builder.mutation({
      query: (id) => ({
        url: `/admin/broadcasts/${encodeURIComponent(id)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Broadcasts', 'PushStats', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    getBroadcastImagePresignedUrl: builder.mutation({
      query: ({ filename, contentType }) => ({
        url: '/admin/broadcasts/image-presigned',
        method: 'POST',
        body: { filename, contentType },
      }),
    }),
    getHeroBanners: builder.query({
      query: () => '/admin/hero-banners',
      providesTags: ['HeroBanners'],
      transformResponse: (res) => res.data || [],
    }),
    createHeroBanner: builder.mutation({
      query: (body) => ({
        url: '/admin/hero-banners',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['HeroBanners', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    updateHeroBanner: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `/admin/hero-banners/${id}`,
        method: 'PATCH',
        body: patch,
      }),
      invalidatesTags: ['HeroBanners', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    deleteHeroBanner: builder.mutation({
      query: (id) => ({
        url: `/admin/hero-banners/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['HeroBanners', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    getBannerImagePresignedUrl: builder.mutation({
      query: ({ filename, contentType }) => ({
        url: '/admin/hero-banners/image-presigned',
        method: 'POST',
        body: { filename, contentType },
      }),
    }),
    getRadioStations: builder.query({
      query: () => '/admin/radio-stations',
      providesTags: ['RadioStations'],
      transformResponse: (res) => res.data || [],
    }),
    createRadioStation: builder.mutation({
      query: (body) => ({
        url: '/admin/radio-stations',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['RadioStations', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    updateRadioStation: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `/admin/radio-stations/${id}`,
        method: 'PATCH',
        body: patch,
      }),
      invalidatesTags: ['RadioStations', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    deleteRadioStation: builder.mutation({
      query: (id) => ({
        url: `/admin/radio-stations/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['RadioStations', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    getRadioCoverPresignedUrl: builder.mutation({
      query: ({ filename, contentType }) => ({
        url: '/admin/radio-stations/image-presigned',
        method: 'POST',
        body: { filename, contentType },
      }),
    }),
    refundOrder: builder.mutation({
      query: ({ id, reason }) => ({
        url: `/admin/orders/${id}/refund`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['Orders', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    getAdminCoupons: builder.query({
      query: () => '/admin/coupons',
      providesTags: ['Coupons'],
      transformResponse: (res) => res.data || [],
    }),
    createCoupon: builder.mutation({
      query: (body) => ({
        url: '/admin/coupons',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Coupons', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    updateCoupon: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `/admin/coupons/${id}`,
        method: 'PATCH',
        body: patch,
      }),
      invalidatesTags: ['Coupons', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    deleteCoupon: builder.mutation({
      query: (id) => ({
        url: `/admin/coupons/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Coupons', 'Audit'],
      transformResponse: (res) => res.data,
    }),

    // Platform Settings, Diagnostics, Reviews & Security
    getPlatformSettings: builder.query({
      query: () => '/admin/platform-settings',
      providesTags: ['PlatformSettings'],
      transformResponse: (res) => res.data,
    }),
    updatePlatformSettings: builder.mutation({
      query: (body) => ({
        url: '/admin/platform-settings',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['PlatformSettings', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    getSystemDiagnostics: builder.query({
      query: () => '/admin/diagnostics',
      providesTags: ['Diagnostics', 'AdminMedia'],
      transformResponse: (res) => res.data,
    }),
    sendTestEmail: builder.mutation({
      query: (body = {}) => ({
        url: '/admin/diagnostics/test-email',
        method: 'POST',
        body,
      }),
      transformResponse: (res) => res.data,
    }),
    getEmailRegistry: builder.query({
      query: () => '/admin/emails/registry',
      providesTags: ['PlatformSettings', 'Diagnostics'],
      transformResponse: (res) => res.data,
    }),
    sendEmailTemplateTest: builder.mutation({
      query: (body) => ({
        url: '/admin/emails/preview-test',
        method: 'POST',
        body,
      }),
      transformResponse: (res) => res.data,
    }),
    getBackendLogs: builder.query({
      query: (params = {}) => {
        const sp = new URLSearchParams();
        if (params.level && params.level !== 'all') sp.set('level', params.level);
        if (params.statusGroup && params.statusGroup !== 'all') sp.set('statusGroup', params.statusGroup);
        if (params.instanceId && params.instanceId !== 'all') sp.set('instanceId', params.instanceId);
        if (params.hours) sp.set('hours', String(params.hours));
        if (params.search) sp.set('search', params.search);
        if (params.page) sp.set('page', String(params.page));
        if (params.limit) sp.set('limit', String(params.limit));
        const qs = sp.toString();
        return `/admin/logs/backend${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['BackendLogs'],
      transformResponse: (res) => res.data,
    }),
    clearBackendLogs: builder.mutation({
      query: (olderThanDays = 7) => ({
        url: `/admin/logs/backend?olderThanDays=${encodeURIComponent(olderThanDays)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['BackendLogs', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    sendTestPush: builder.mutation({
      query: (body = {}) => ({
        url: '/admin/diagnostics/test-push',
        method: 'POST',
        body,
      }),
      transformResponse: (res) => res.data,
    }),
    getAdminReviews: builder.query({
      query: ({ filter = 'all', search = '' } = {}) => {
        const sp = new URLSearchParams();
        if (filter) sp.set('filter', filter);
        if (search.trim()) sp.set('search', search.trim());
        const qs = sp.toString();
        return `/admin/reviews${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['Reviews'],
      transformResponse: (res) => res.data || [],
    }),
    moderateAdminReview: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `/admin/reviews/${id}`,
        method: 'PATCH',
        body: patch,
      }),
      invalidatesTags: ['Reviews', 'Products', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    deleteAdminReview: builder.mutation({
      query: (id) => ({
        url: `/admin/reviews/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Reviews', 'Products', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    updateAdminUserPermissions: builder.mutation({
      query: ({ id, adminPermissions }) => ({
        url: `/admin/users/${id}/permissions`,
        method: 'PATCH',
        body: { adminPermissions },
      }),
      invalidatesTags: ['Users', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    changeAdminPassword: builder.mutation({
      query: (body) => ({
        url: '/admin/account/change-password',
        method: 'POST',
        body,
      }),
      transformResponse: (res) => res.data,
    }),
    getAdminSessions: builder.query({
      query: () => '/admin/account/sessions',
      providesTags: ['Sessions'],
      transformResponse: (res) => res.data || [],
    }),
    revokeAdminSession: builder.mutation({
      query: (sessionId) => ({
        url: `/admin/account/sessions/${sessionId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Sessions'],
      transformResponse: (res) => res.data,
    }),

    // Moderation Reports & Support Messages
    getAdminReports: builder.query({
      query: (params = {}) => {
        const sp = new URLSearchParams();
        if (params.status && params.status !== 'all') sp.set('status', params.status);
        if (params.targetType && params.targetType !== 'all') sp.set('targetType', params.targetType);
        if (params.search && params.search.trim()) sp.set('search', params.search.trim());
        if (params.page) sp.set('page', String(params.page));
        if (params.limit) sp.set('limit', String(params.limit));
        const qs = sp.toString();
        return `/admin/reports${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['Reports'],
      transformResponse: (res) => res.data,
    }),
    getAdminReportDetail: builder.query({
      query: (id) => `/admin/reports/${id}`,
      providesTags: ['Reports'],
      transformResponse: (res) => res.data,
    }),
    resolveAdminReport: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/reports/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Reports', 'Overview', 'AdminMedia', 'Reviews', 'Users', 'Artists', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    getAdminSupportMessages: builder.query({
      query: (params = {}) => {
        const sp = new URLSearchParams();
        if (params.status && params.status !== 'all') sp.set('status', params.status);
        if (params.search && params.search.trim()) sp.set('search', params.search.trim());
        if (params.page) sp.set('page', String(params.page));
        const qs = sp.toString();
        return `/admin/support-messages${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['SupportMessages'],
      transformResponse: (res) => res.data,
    }),
    updateAdminSupportMessage: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/support-messages/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['SupportMessages', 'Overview'],
      transformResponse: (res) => res.data,
    }),

    // Bulk Store Fulfillment & Inventory Alerts
    getStoreInventoryAlerts: builder.query({
      query: () => '/admin/store/inventory-alerts',
      providesTags: ['Products', 'StoreSettings'],
      transformResponse: (res) => res.data,
    }),
    bulkUpdateStoreStock: builder.mutation({
      query: (body) => ({
        url: '/admin/store/bulk-stock',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Products', 'Audit'],
      transformResponse: (res) => res.data,
    }),
    bulkFulfillOrders: builder.mutation({
      query: (body) => ({
        url: '/admin/orders/bulk-fulfill',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Orders', 'Overview', 'Audit'],
      transformResponse: (res) => res.data,
    }),

    getAbandonedCarts: builder.query({
      query: ({ minIdleHours = 2 } = {}) => `/admin/store/abandoned-carts?minIdleHours=${minIdleHours}`,
      providesTags: ['Orders', 'StoreSettings'],
      transformResponse: (res) => res.data,
    }),
    sendCartRecovery: builder.mutation({
      query: ({ cartId, couponCode = '' }) => ({
        url: `/admin/store/abandoned-carts/${cartId}/recover`,
        method: 'POST',
        body: { couponCode },
      }),
      invalidatesTags: ['Orders', 'Audit'],
      transformResponse: (res) => res.data,
    }),

    getSubscriptionChurnRadar: builder.query({
      query: ({ days = 30 } = {}) => `/admin/subscriptions/churn-radar?days=${days}`,
      providesTags: ['Subscriptions'],
      transformResponse: (res) => res.data,
    }),
    sendSubscriptionWinBack: builder.mutation({
      query: ({ id, customMessage = '', promoHint = '' }) => ({
        url: `/admin/subscriptions/${id}/winback`,
        method: 'POST',
        body: { customMessage, promoHint },
      }),
      invalidatesTags: ['Subscriptions', 'Audit'],
      transformResponse: (res) => res.data,
    }),

    sendTestOpsAlert: builder.mutation({
      query: () => ({
        url: '/admin/ops/test-alert',
        method: 'POST',
      }),
      transformResponse: (res) => res.data,
    }),

    // Automated Ops Jobs & Queue Control
    getOpsOverview: builder.query({
      query: () => '/admin/ops/overview',
      providesTags: ['Ops', 'Users', 'Orders', 'AdminMedia', 'AdminAlbums'],
      transformResponse: (res) => res.data,
    }),
    runOpsJob: builder.mutation({
      query: (job) => ({
        url: '/admin/ops/run',
        method: 'POST',
        body: { job },
      }),
      invalidatesTags: ['Ops', 'Orders', 'Users', 'AdminMedia', 'AdminAlbums', 'Subscriptions', 'Audit'],
      transformResponse: (res) => res.data,
    }),

    // Dynamic Merchandising & Editorial Controls
    getMerchandisingOverview: builder.query({
      query: (search = '') =>
        `/admin/merchandising${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`,
      providesTags: ['Merchandising', 'AdminMedia', 'AdminAlbums', 'Playlists', 'Products'],
      transformResponse: (res) => res.data,
    }),
    updateMerchandisingItem: builder.mutation({
      query: ({ entityType, id, ...body }) => ({
        url: `/admin/merchandising/${entityType}/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Merchandising', 'AdminMedia', 'AdminAlbums', 'Playlists', 'Products', 'Ops', 'Audit'],
      transformResponse: (res) => res.data,
    }),
  }),
});

export const {
  useGetOverviewQuery,
  useGetAuditLogsQuery,
  useGetAdminArtistsQuery,
  useGetAllArtistsQuery,
  useCreateArtistMutation,
  useUpdateArtistMutation,
  useDeleteArtistMutation,
  useSuspendArtistMutation,
  useActivateArtistMutation,
  useLinkArtistOwnerMutation,
  useGetArtistAvatarPresignedUrlMutation,
  useGetArtistApplicationsQuery,
  useReviewArtistApplicationMutation,
  useGetAdminMediaQuery,
  useGetAdminMediaByIdQuery,
  useGetAdminMediaPreviewQuery,
  useLazyGetAdminMediaPreviewQuery,
  useUpdateAdminMediaMutation,
  useDeleteAdminMediaMutation,
  useRestoreAdminMediaMutation,
  useReconcileAdminMediaMutation,
  useBulkAdminMediaMutation,
  useRetryTranscodeMediaMutation,
  useReviewMediaMutation,
  useAnnounceMediaMutation,
  useGetPlansQuery,
  useCreatePlanMutation,
  useUpdatePlanMutation,
  useSeedDefaultPlansMutation,
  useGetAdminSubscriptionsQuery,
  useGetAdminUserSubscriptionHistoryQuery,
  useGrantAdminSubscriptionMutation,
  useUpdateAdminSubscriptionStatusMutation,
  useGetAdminSubscriptionTransactionsQuery,
  useGetProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useGetProductImagePresignedUrlMutation,
  useGetOrdersQuery,
  useGetOrderByIdQuery,
  useLazyGetOrderInvoiceQuery,
  useSendOrderInvoiceMutation,
  useFulfillOrderMutation,
  useAddOrderTrackingEventMutation,
  useDispatchOrderCourierMutation,
  useNotifyOrderMutation,
  useRefundOrderMutation,
  useGetCouriersQuery,
  useUpsertCourierMutation,
  useTestCourierMutation,
  useDeleteCourierMutation,
  useGetStoreSettingsQuery,
  useUpdateStoreSettingsMutation,
  useGetUsersQuery,
  useGetUsersDirectoryQuery,
  useGetUserDetailQuery,
  useUpdateUserMutation,
  useRevokeUserSessionsMutation,
  useDeleteAdminUserMutation,
  useRestoreAdminUserMutation,
  usePurgeAdminUserMutation,
  useGetUserPlaylistsQuery,
  useGetPlaylistByIdQuery,
  useCreatePlaylistMutation,
  useUpdatePlaylistMutation,
  useAddMediaToPlaylistMutation,
  useRemoveMediaFromPlaylistMutation,
  useDeletePlaylistMutation,
  useGetPlaylistCoverPresignedUrlMutation,
  useGetStudioAlbumsQuery,
  useGetStudioAlbumByIdQuery,
  useGetAlbumCoverPresignedUrlMutation,
  useCreateStudioAlbumMutation,
  useUpdateStudioAlbumMutation,
  useAddTracksToAlbumMutation,
  useReorderAlbumTracksMutation,
  useRemoveTrackFromAlbumMutation,
  useSubmitStudioAlbumMutation,
  useWithdrawStudioAlbumMutation,
  useDeleteStudioAlbumMutation,
  useGetAdminAlbumsQuery,
  useGetAdminAlbumByIdQuery,
  useReviewAdminAlbumMutation,
  useGetPushStatsQuery,
  useEstimatePushReachMutation,
  useGetBroadcastsQuery,
  useGetBroadcastDetailsQuery,
  useSendBroadcastMutation,
  useCancelBroadcastMutation,
  useGetBroadcastImagePresignedUrlMutation,
  useGetAnalyticsOverviewQuery,
  useGetAnalyticsMediaQuery,
  useGetAnalyticsAlbumsQuery,
  useGetAnalyticsAlbumDetailQuery,
  useGetAnalyticsArtistsQuery,
  useGetAnalyticsArtistDetailQuery,
  useGetAnalyticsRadioQuery,
  useGetAnalyticsMediaDetailQuery,
  useGetAnalyticsAudienceQuery,
  useGetAnalyticsCommerceQuery,
  useGetAnalyticsFinanceQuery,
  useGetHeroBannersQuery,
  useCreateHeroBannerMutation,
  useUpdateHeroBannerMutation,
  useDeleteHeroBannerMutation,
  useGetBannerImagePresignedUrlMutation,
  useGetRadioStationsQuery,
  useCreateRadioStationMutation,
  useUpdateRadioStationMutation,
  useDeleteRadioStationMutation,
  useGetRadioCoverPresignedUrlMutation,
  useGetAdminCouponsQuery,
  useCreateCouponMutation,
  useUpdateCouponMutation,
  useDeleteCouponMutation,
  useGetPlatformSettingsQuery,
  useUpdatePlatformSettingsMutation,
  useGetSystemDiagnosticsQuery,
  useSendTestEmailMutation,
  useGetEmailRegistryQuery,
  useSendEmailTemplateTestMutation,
  useGetBackendLogsQuery,
  useClearBackendLogsMutation,
  useSendTestPushMutation,
  useGetAdminReviewsQuery,
  useModerateAdminReviewMutation,
  useDeleteAdminReviewMutation,
  useUpdateAdminUserPermissionsMutation,
  useChangeAdminPasswordMutation,
  useGetAdminSessionsQuery,
  useRevokeAdminSessionMutation,
  useGetAdminReportsQuery,
  useGetAdminReportDetailQuery,
  useResolveAdminReportMutation,
  useGetAdminSupportMessagesQuery,
  useUpdateAdminSupportMessageMutation,
  useGetStoreInventoryAlertsQuery,
  useBulkUpdateStoreStockMutation,
  useBulkFulfillOrdersMutation,
  useGetAbandonedCartsQuery,
  useSendCartRecoveryMutation,
  useGetSubscriptionChurnRadarQuery,
  useSendSubscriptionWinBackMutation,
  useSendTestOpsAlertMutation,
  useGetOpsOverviewQuery,
  useRunOpsJobMutation,
  useGetMerchandisingOverviewQuery,
  useUpdateMerchandisingItemMutation,
} = adminApi;
