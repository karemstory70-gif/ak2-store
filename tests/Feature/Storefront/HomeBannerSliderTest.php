<?php

use App\Filament\Resources\BannerResource\Pages\CreateBanner;
use App\Filament\Resources\BannerResource\Pages\EditBanner;
use App\Models\Banner;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Livewire\Livewire;

it('renders active complete hero banners created in Filament in sort order', function () {
    User::factory()->create();
    $administrator = User::factory()->create();

    Storage::fake('public');
    $this->actingAs($administrator);

    $createdBanners = [];

    foreach ([
        ['title' => 'Hero One', 'sort_order' => 20, 'is_active' => true],
        ['title' => 'Hero Two', 'sort_order' => 10, 'is_active' => true],
        ['title' => 'Inactive Hero', 'sort_order' => 0, 'is_active' => false],
        ['title' => '', 'sort_order' => 5, 'is_active' => true],
    ] as $index => $attributes) {
        Livewire::test(CreateBanner::class)
            ->fillForm([
                'title' => $attributes['title'],
                'subtitle' => 'Description '.$index,
                'placement' => 'homepage_hero',
                'image_path' => UploadedFile::fake()->image("hero-{$index}.png"),
                'button_text' => 'Shop now',
                'button_url' => 'https://example.test/products',
                'is_active' => $attributes['is_active'],
                'sort_order' => $attributes['sort_order'],
            ])
            ->call('create')
            ->assertNotified();

        $createdBanners[] = Banner::query()->latest('id')->firstOrFail();
    }

    foreach ($createdBanners as $banner) {
        expect(Storage::disk('public')->exists($banner->image_path))->toBeTrue();
    }

    Banner::query()->create([
        'title' => 'Missing Image Hero',
        'placement' => 'homepage_hero',
        'image_path' => 'banners/missing-image.png',
        'is_active' => true,
        'sort_order' => 3,
    ]);

    $response = $this->get(route('home'))->assertOk();
    preg_match_all('/data-banner-id="(\d+)"/', $response->getContent(), $matches);

    expect($matches[1])->toBe([
        (string) $createdBanners[1]->id,
        (string) $createdBanners[0]->id,
    ]);

    $response
        ->assertSee('data-banner-slider', false)
        ->assertSee('data-banner-previous', false)
        ->assertSee('data-banner-next', false)
        ->assertSee('data-banner-indicator', false)
        ->assertSee('assets/js/banner-slider.js', false)
        ->assertSee('--hero-background-image: url(', false)
        ->assertSee('/storage/'.$createdBanners[1]->image_path, false)
        ->assertDontSee('Inactive Hero', false)
        ->assertDontSee('Description 3', false)
        ->assertDontSee('Missing Image Hero', false);

    Livewire::test(EditBanner::class, ['record' => $createdBanners[0]->getRouteKey()])
        ->fillForm([
            'is_active' => true,
            'sort_order' => 5,
        ])
        ->call('save')
        ->assertNotified();

    $response = $this->get(route('home'))->assertOk();
    preg_match_all('/data-banner-id="(\d+)"/', $response->getContent(), $matches);

    expect($matches[1])->toBe([
        (string) $createdBanners[0]->id,
        (string) $createdBanners[1]->id,
    ]);

    Livewire::test(EditBanner::class, ['record' => $createdBanners[0]->getRouteKey()])
        ->fillForm([
            'is_active' => false,
        ])
        ->call('save')
        ->assertNotified();

    $this->get(route('home'))
        ->assertOk()
        ->assertSee('data-banner-id="'.$createdBanners[1]->id.'"', false)
        ->assertDontSee('data-banner-id="'.$createdBanners[0]->id.'"', false);

    Livewire::test(EditBanner::class, ['record' => $createdBanners[1]->getRouteKey()])
        ->callAction('delete')
        ->assertNotified();

    $this->assertModelMissing($createdBanners[1]);
    $this->get(route('home'))
        ->assertOk()
        ->assertDontSee('data-banner-id="'.$createdBanners[1]->id.'"', false);
});
