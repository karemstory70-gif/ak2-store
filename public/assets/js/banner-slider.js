(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

    document.querySelectorAll('[data-banner-slider]').forEach((slider) => {
        const slides = Array.from(slider.querySelectorAll('[data-banner-slide]'));
        const indicators = Array.from(slider.querySelectorAll('[data-banner-indicator]'));
        const previousButton = slider.querySelector('[data-banner-previous]');
        const nextButton = slider.querySelector('[data-banner-next]');

        if (slides.length < 2) {
            return;
        }

        let currentIndex = Math.max(0, slides.findIndex((slide) => slide.classList.contains('is-active')));
        let timer = null;
        let hovered = false;
        let focused = false;
        let touching = false;
        let pointerStart = null;

        const setBackground = (slide) => {
            const imageUrl = slide.dataset.bannerImageUrl;
            const mobileImageUrl = slide.dataset.bannerMobileImageUrl;

            if (imageUrl) {
                slide.style.setProperty('--hero-background-image', `url("${imageUrl}")`);
            }

            if (mobileImageUrl) {
                slide.style.setProperty('--hero-mobile-background-image', `url("${mobileImageUrl}")`);
            } else {
                slide.style.removeProperty('--hero-mobile-background-image');
            }
        };

        const showSlide = (index) => {
            const nextIndex = (index + slides.length) % slides.length;

            if (nextIndex === currentIndex) {
                return;
            }

            const previousSlide = slides[currentIndex];
            const nextSlide = slides[nextIndex];

            setBackground(nextSlide);
            previousSlide.classList.remove('is-active');
            previousSlide.setAttribute('aria-hidden', 'true');
            nextSlide.classList.add('is-active');
            nextSlide.setAttribute('aria-hidden', 'false');

            indicators.forEach((indicator, indicatorIndex) => {
                const isActive = indicatorIndex === nextIndex;
                indicator.classList.toggle('is-active', isActive);
                indicator.setAttribute('aria-current', isActive ? 'true' : 'false');
            });

            currentIndex = nextIndex;
        };

        const synchronizeAutoplay = () => {
            const canAutoplay = !motionPreference.matches
                && !hovered
                && !focused
                && !touching
                && !document.hidden;

            if (canAutoplay && timer === null) {
                timer = window.setInterval(() => showSlide(currentIndex + 1), 5000);
            } else if (!canAutoplay && timer !== null) {
                window.clearInterval(timer);
                timer = null;
            }
        };

        previousButton?.addEventListener('click', () => showSlide(currentIndex - 1));
        nextButton?.addEventListener('click', () => showSlide(currentIndex + 1));

        indicators.forEach((indicator) => {
            indicator.addEventListener('click', () => {
                showSlide(Number(indicator.dataset.bannerIndex));
            });
        });

        slider.addEventListener('mouseenter', () => {
            hovered = true;
            synchronizeAutoplay();
        });

        slider.addEventListener('mouseleave', () => {
            hovered = false;
            synchronizeAutoplay();
        });

        slider.addEventListener('focusin', () => {
            focused = true;
            synchronizeAutoplay();
        });

        slider.addEventListener('focusout', () => {
            window.setTimeout(() => {
                focused = slider.contains(document.activeElement);
                synchronizeAutoplay();
            }, 0);
        });

        slider.addEventListener('pointerdown', (event) => {
            if (event.pointerType !== 'touch' || event.target.closest('button, a')) {
                return;
            }

            pointerStart = { x: event.clientX, y: event.clientY };
            touching = true;
            synchronizeAutoplay();
        });

        const finishTouch = (event) => {
            if (!pointerStart) {
                return;
            }

            const deltaX = event.clientX - pointerStart.x;
            const deltaY = event.clientY - pointerStart.y;

            if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
                const isRtl = window.getComputedStyle(slider).direction === 'rtl';
                const movedForward = isRtl ? deltaX > 0 : deltaX < 0;

                showSlide(currentIndex + (movedForward ? 1 : -1));
            }

            pointerStart = null;
            touching = false;
            synchronizeAutoplay();
        };

        slider.addEventListener('pointerup', finishTouch);
        slider.addEventListener('pointercancel', finishTouch);

        slider.addEventListener('keydown', (event) => {
            const isRtl = window.getComputedStyle(slider).direction === 'rtl';

            if (event.key === 'ArrowRight') {
                showSlide(currentIndex + (isRtl ? -1 : 1));
            } else if (event.key === 'ArrowLeft') {
                showSlide(currentIndex + (isRtl ? 1 : -1));
            }
        });

        document.addEventListener('visibilitychange', synchronizeAutoplay);
        motionPreference.addEventListener?.('change', synchronizeAutoplay);

        slides.forEach((slide) => {
            if (slide.classList.contains('is-active')) {
                setBackground(slide);
            }
        });

        synchronizeAutoplay();
    });
})();
