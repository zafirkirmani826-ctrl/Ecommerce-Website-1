// RTK Query - saara data fetching ab Redux Toolkit Query ke zariye hota hai
// (products, categories, reviews, instructions, orders, admin, auth).
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

const baseQuery = fetchBaseQuery({
  baseUrl: '/api',
  prepareHeaders: headers => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) headers.set('Authorization', 'Bearer ' + token);
    }
    return headers;
  },
});

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['Product', 'Category', 'Review', 'Instruction', 'User', 'Order', 'Stats'],
  endpoints: builder => ({
    // ---------- Products ----------
    getProducts: builder.query({
      query: (params = {}) => {
        const p = new URLSearchParams();
        for (const k of ['category', 'q', 'sort', 'limit', 'seller', 'all']) {
          if (params[k]) p.set(k, params[k]);
        }
        return '/products?' + p.toString();
      },
      providesTags: ['Product'],
    }),
    getProduct: builder.query({
      query: id => '/products/' + id,
      providesTags: (r, e, id) => [{ type: 'Product', id }],
    }),
    createProduct: builder.mutation({
      query: body => ({ url: '/products', method: 'POST', body }),
      invalidatesTags: ['Product', 'Stats'],
    }),
    updateProduct: builder.mutation({
      query: ({ id, ...body }) => ({ url: '/products/' + id, method: 'PUT', body }),
      invalidatesTags: (r, e, { id }) => ['Product', 'Stats', { type: 'Product', id }],
    }),
    deleteProduct: builder.mutation({
      query: id => ({ url: '/products/' + id, method: 'DELETE' }),
      invalidatesTags: ['Product', 'Stats'],
    }),

    // ---------- Categories ----------
    getCategories: builder.query({
      query: () => '/categories',
      providesTags: ['Category'],
    }),

    // ---------- Health (Supabase live/demo mode pill) ----------
    getHealth: builder.query({
      query: () => '/health',
    }),

    // ---------- Reviews (customer -> seller products) ----------
    getProductReviews: builder.query({
      query: productId => '/reviews/product/' + productId,
      providesTags: (r, e, productId) => [{ type: 'Review', id: productId }],
    }),
    getMyProductReviews: builder.query({
      query: () => '/reviews/mine',
      providesTags: ['Review'],
    }),
    addReview: builder.mutation({
      query: body => ({ url: '/reviews', method: 'POST', body }),
      invalidatesTags: (r, e, { product_id }) => ['Review', 'Product', { type: 'Review', id: product_id }],
    }),
    deleteReview: builder.mutation({
      query: id => ({ url: '/reviews/' + id, method: 'DELETE' }),
      invalidatesTags: ['Review', 'Product'],
    }),

    // ---------- Instructions (admin -> sellers) ----------
    getInstructions: builder.query({
      query: () => '/instructions',
      providesTags: ['Instruction'],
    }),
    addInstruction: builder.mutation({
      query: body => ({ url: '/instructions', method: 'POST', body }),
      invalidatesTags: ['Instruction'],
    }),
    deleteInstruction: builder.mutation({
      query: id => ({ url: '/instructions/' + id, method: 'DELETE' }),
      invalidatesTags: ['Instruction'],
    }),

    // ---------- Auth ----------
    login: builder.mutation({
      query: body => ({ url: '/auth/login', method: 'POST', body }),
    }),
    signup: builder.mutation({
      query: body => ({ url: '/auth/signup', method: 'POST', body }),
    }),
    forgotPassword: builder.mutation({
      query: body => ({ url: '/auth/forgot', method: 'POST', body }),
    }),
    resetPassword: builder.mutation({
      query: body => ({ url: '/auth/reset', method: 'POST', body }),
    }),
    getMe: builder.query({
      query: () => '/auth/me',
    }),

    // ---------- Orders ----------
    getMyOrders: builder.query({
      query: () => '/orders/mine',
      providesTags: ['Order'],
    }),
    createOrder: builder.mutation({
      query: body => ({ url: '/orders', method: 'POST', body }),
      invalidatesTags: ['Order', 'Stats'],
    }),

    // ---------- Admin ----------
    getAdminStats: builder.query({
      query: () => '/admin/stats',
      providesTags: ['Stats'],
    }),
    getAdminUsers: builder.query({
      query: () => '/admin/users',
      providesTags: ['User'],
    }),
    getAdminOrders: builder.query({
      query: () => '/admin/orders',
      providesTags: ['Order'],
    }),
    updateAdminUser: builder.mutation({
      query: ({ id, ...body }) => ({ url: '/admin/users/' + id, method: 'PUT', body }),
      invalidatesTags: ['User', 'Stats'],
    }),
    deleteAdminUser: builder.mutation({
      query: id => ({ url: '/admin/users/' + id, method: 'DELETE' }),
      invalidatesTags: ['User', 'Stats', 'Product', 'Order'],
    }),
    updateAdminOrder: builder.mutation({
      query: ({ id, ...body }) => ({ url: '/admin/orders/' + id, method: 'PUT', body }),
      invalidatesTags: ['Order', 'Stats'],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetProductQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useGetCategoriesQuery,
  useGetHealthQuery,
  useGetProductReviewsQuery,
  useGetMyProductReviewsQuery,
  useAddReviewMutation,
  useDeleteReviewMutation,
  useGetInstructionsQuery,
  useAddInstructionMutation,
  useDeleteInstructionMutation,
  useLoginMutation,
  useSignupMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useGetMeQuery,
  useGetMyOrdersQuery,
  useCreateOrderMutation,
  useGetAdminStatsQuery,
  useGetAdminUsersQuery,
  useGetAdminOrdersQuery,
  useUpdateAdminUserMutation,
  useDeleteAdminUserMutation,
  useUpdateAdminOrderMutation,
} = apiSlice;
