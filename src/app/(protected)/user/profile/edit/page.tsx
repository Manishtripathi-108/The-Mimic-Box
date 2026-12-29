'use client';

import React, { useEffect, useRef, useState } from 'react';

import Image from 'next/image';
import { useRouter } from 'next/navigation';

import { zodResolver } from '@hookform/resolvers/zod';
import { useSession } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import * as z from 'zod';

import { editProfileAction } from '@/actions/user.actions';
import { Button } from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import ErrorAlert from '@/components/ui/form/ErrorAlert';
import ErrorText from '@/components/ui/form/ErrorText';
import APP_ROUTES from '@/constants/routes/app.routes';
import { profileSchema } from '@/lib/schema/user.validations';

type ProfileFormData = z.infer<typeof profileSchema>;

const Page = () => {
    const router = useRouter();
    const { data: session, status, update } = useSession();
    const [previewImage, setPreviewImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const blobUrlRef = useRef<string | null>(null);

    const {
        register,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ProfileFormData>({
        resolver: zodResolver(profileSchema),
    });

    useEffect(() => {
        if (status !== 'authenticated') return;
        if (session?.user?.provider !== 'credentials') {
            router.replace(APP_ROUTES.USER.PROFILE);
            return;
        }
        setValue('name', session.user?.name || '');
        setValue('email', session.user?.email || '');
        setPreviewImage((prev) => prev ?? session.user?.image ?? null);
    }, [session, status, setValue, router]);

    useEffect(() => {
        return () => {
            if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
        };
    }, []);

    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
            const nextUrl = URL.createObjectURL(file);
            blobUrlRef.current = nextUrl;
            setValue('image', file);
            setPreviewImage(nextUrl);
        }
    };

    const handleRemoveImage = () => {
        if (blobUrlRef.current) {
            URL.revokeObjectURL(blobUrlRef.current);
            blobUrlRef.current = null;
        }
        setValue('image', undefined);
        if (fileInputRef.current) fileInputRef.current.value = '';
        setPreviewImage(session?.user?.image || null);
    };

    const onSubmit = async (data: ProfileFormData) => {
        const response = await editProfileAction(data);

        if (response.success) {
            toast.success(response.message || 'Profile updated successfully');
            update({
                ...session,
                user: {
                    ...session?.user,
                    name: response.payload?.name || session?.user?.name,
                    image: response.payload?.image || session?.user?.image,
                },
            });
        } else {
            response?.data?.forEach((err) => {
                setError(err.path[0] as 'name' | 'email' | 'image', {
                    message: err.message,
                });
            });

            setError('root.serverError', { message: response.message || 'Something went wrong. Please try again Later.' });
        }
    };

    return (
        <div className="shadow-floating-sm mx-auto max-w-lg rounded-lg p-6">
            {/* Header */}
            <header className="text-highlight mb-4 flex items-center gap-2 text-2xl">
                <Icon icon="editProfile" className="size-7" />
                <h2 className="text-2xl font-semibold">Edit Profile</h2>
            </header>

            <hr className="mb-4" />

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)}>
                <fieldset disabled={isSubmitting}>
                    <legend className="sr-only">Profile Edit Form</legend>

                    {/* Name Field */}
                    <div className="form-group">
                        <label htmlFor="name" className="form-text">
                            Name
                        </label>
                        <div className="form-field-wrapper">
                            <Icon icon="person" className="form-icon" />
                            <input
                                id="name"
                                type="text"
                                {...register('name')}
                                className="form-field"
                                placeholder="Enter your name"
                                data-invalid={!!errors.name}
                                aria-invalid={!!errors.name}
                            />
                        </div>
                        <ErrorText text={errors.name?.message} />
                    </div>

                    {/* Email Field (Read-only) */}
                    <div className="form-group">
                        <label htmlFor="email" className="form-text">
                            Email Address
                        </label>
                        <div className="form-field-wrapper">
                            <Icon icon="email" className="form-icon" />
                            <input
                                id="email"
                                type="email"
                                readOnly
                                {...register('email')}
                                placeholder="Enter your email"
                                className="form-field cursor-not-allowed opacity-70"
                                data-invalid={!!errors.email}
                                aria-invalid={!!errors.email}
                            />
                        </div>
                        <ErrorText text={errors.email?.message} />
                    </div>

                    {/* Profile Image Upload */}
                    <div className="form-group">
                        <label className="form-text">Profile Image</label>
                        {previewImage && (
                            <div className="flex items-center gap-3">
                                <Image
                                    src={previewImage}
                                    alt="Profile Preview"
                                    width={80}
                                    height={80}
                                    className="rounded-full border border-gray-300"
                                />
                                <button
                                    type="button"
                                    className="text-danger text-sm hover:underline"
                                    onClick={handleRemoveImage}>
                                    Remove
                                </button>
                            </div>
                        )}
                        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageChange} className="form-field" />
                        <ErrorText text={errors.image?.message} />
                    </div>

                    <ErrorAlert text={errors.root?.serverError?.message} />

                    <hr className="my-5" />

                    {/* Submit Button */}
                    <Button type="submit" variant="highlight" className="w-full" disabled={isSubmitting}>
                        {isSubmitting ? 'Saving...' : 'Save Changes'}
                    </Button>
                </fieldset>
            </form>
        </div>
    );
};

export default Page;
