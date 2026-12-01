import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { BASE_URL } from '../../constant';

export const mediaApi = createApi({
    reducerPath: 'mediaApi',
    baseQuery: fetchBaseQuery({
        baseUrl: BASE_URL,
        prepareHeaders: (headers, { getState }) => {
            const token = localStorage.getItem('token');
            if (token) {
                headers.set('Authorization', `Bearer ${token}`);
            }
            return headers;
        },
    }),
    tagTypes: ['Media', 'AdminMedia'],
    endpoints: (builder) => ({
        initiateUpload: builder.mutation({
            query: ({ filename, contentType }) => ({
                url: '/media/initiate-upload',
                method: 'POST',
                body: { filename, contentType },
            }),
            providesTags: ['Media'],
        }),
        getPresignedUrls: builder.mutation({
            query: ({ uploadId, key, partNumbers }) => ({
                url: '/media/presigned-urls',
                method: 'POST',
                body: { uploadId, key, partNumbers },
            }),
            providesTags: ['Media'],
        }),
        completeUpload: builder.mutation({
            query: ({ uploadId, key, parts, thumbnailKey, thumbnailUrl, formData, ...rest }) => ({
                url: '/media/complete-upload',
                method: 'POST',
                body: { uploadId, key, parts, thumbnailKey, thumbnailUrl, ...formData, ...rest },
            }),
            invalidatesTags: ['Media', 'AdminMedia'],
        }),
        getAllMedia: builder.query({
            query: () => ({
                url: '/media/all',
                method: 'GET',
            }),
            providesTags: ['Media'],
            transformResponse: (response) => response.data, // Assuming the API returns { data: [...] }
        }),
        getMediaById: builder.query({
            query: (id) => ({
                url: `/media/${id}`,
                method: 'GET',
            }),
            providesTags: ['Media'],
            transformResponse: (response) => response.data, // Assuming the API returns { data: {...} }
        }),
        editMedia: builder.mutation({
            query: ({ id, ...data }) => ({
                url: `/admin/media/${id}`,
                method: 'PATCH',
                body: data,
            }),
            invalidatesTags: ['Media'],
            transformResponse: (response) => response.data,
        }),
        deleteMedia: builder.mutation({
            query: (id) => ({
                url: `/admin/media/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Media'],
        }),
        initiateThumbnailUpload: builder.mutation({
            query: ({ mediaId, filename, contentType }) => ({
                url: '/media/initiate-thumbnail-upload',
                method: 'POST',
                body: { mediaId, filename, contentType },
            }),
            providesTags: ['Media'],
        }),
        uploadThumbnail: builder.mutation({
            query: ({ mediaId, key }) => ({
                url: '/media/thumbnail-upload',
                method: 'POST',
                body: { mediaId, key },
            }),
            invalidatesTags: ['Media'],
        }),


    }),
});

export const {
    useInitiateUploadMutation,
    useGetPresignedUrlsMutation,
    useCompleteUploadMutation,
    useGetAllMediaQuery,
    useGetMediaByIdQuery,
    useEditMediaMutation,
    useDeleteMediaMutation,
    useInitiateThumbnailUploadMutation,
    useUploadThumbnailMutation,
} = mediaApi;